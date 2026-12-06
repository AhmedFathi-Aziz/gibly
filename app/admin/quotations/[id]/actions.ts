"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import {
  auditLogs,
  notifications,
  orders,
  productRequests,
  quotationItems,
  quotationMessages,
  quotationRevisions,
  quotations,
  requestedProducts,
  requestStatusEvents,
} from "@/lib/db/schema";
import { parseQuotationItems } from "@/lib/admin/quotation-form";
import { canEditQuotation } from "@/lib/admin/quotation-state";

function calculateQuote(formData: FormData) {
  const items = parseQuotationItems(formData);
  const input = z
    .object({
      quotationId: z.string().uuid(),
      currencyCode: z
        .string()
        .trim()
        .regex(/^[A-Z]{3}$/),
      serviceFeeMinor: z.coerce.number().int().min(0),
      shippingCostMinor: z.coerce.number().int().min(0),
      customsMinor: z.coerce.number().int().min(0),
      taxesMinor: z.coerce.number().int().min(0),
      otherChargesMinor: z.coerce.number().int().min(0),
      termsText: z.string().trim().max(10000).optional(),
      expiresAt: z.string().optional(),
    })
    .parse({
      quotationId: formData.get("quotationId"),
      currencyCode: String(formData.get("currencyCode") ?? "").toUpperCase(),
      serviceFeeMinor: formData.get("serviceFeeMinor"),
      shippingCostMinor: formData.get("shippingCostMinor"),
      customsMinor: formData.get("customsMinor"),
      taxesMinor: formData.get("taxesMinor"),
      otherChargesMinor: formData.get("otherChargesMinor"),
      termsText: formData.get("termsText") || undefined,
      expiresAt: formData.get("expiresAt") || undefined,
    });
  return { ...input, items };
}

function safeTotal(parts: bigint[]) {
  const total = parts.reduce((sum, part) => sum + part, BigInt(0));
  if (total < BigInt(0) || total > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Quotation total exceeds the supported integer range.");
  }
  return Number(total);
}

export async function updateQuotation(formData: FormData) {
  const input = calculateQuote(formData);
  const { db, session } = await getAuthorizedAdminContext([
    "quotations.manage",
  ]);
  if (!session) redirect("/sign-in");

  const [quotation] = await db
    .select()
    .from(quotations)
    .where(eq(quotations.id, input.quotationId))
    .limit(1);
  if (!quotation) throw new Error("Quotation not found.");
  const [existingOrder] =
    quotation.status === "accepted"
      ? await db
          .select({ id: orders.id })
          .from(orders)
          .where(eq(orders.requestId, quotation.requestId))
          .limit(1)
      : [];
  if (!canEditQuotation(quotation.status, Boolean(existingOrder))) {
    throw new Error("Accepted or rejected quotations cannot be modified.");
  }
  if (input.items.some((item) => item.currencyCode !== input.currencyCode)) {
    throw new Error("Every quotation item must use the quotation currency.");
  }
  const requestedProductIds = input.items
    .map((item) => item.requestedProductId)
    .filter((id): id is string => Boolean(id));
  if (new Set(requestedProductIds).size !== requestedProductIds.length) {
    throw new Error("A requested product can only be quoted once.");
  }
  if (requestedProductIds.length) {
    const linkedProducts = await db
      .select({ id: requestedProducts.id })
      .from(requestedProducts)
      .where(
        and(
          eq(requestedProducts.requestId, quotation.requestId),
          inArray(requestedProducts.id, requestedProductIds),
        ),
      );
    if (linkedProducts.length !== requestedProductIds.length) {
      throw new Error(
        "A quotation item references a product from another request.",
      );
    }
  }

  let subtotal = BigInt(0);
  const lineTotals: Array<{
    item: (typeof input.items)[number];
    total: bigint;
  }> = [];
  for (const item of input.items) {
    const lineTotal = BigInt(item.unitPriceMinor) * BigInt(item.quantity);
    if (lineTotal > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error("A quotation line total exceeds the supported range.");
    }
    subtotal += lineTotal;
    lineTotals.push({ item, total: lineTotal });
  }
  const subtotalMinor = safeTotal([subtotal]);
  const totalMinor = safeTotal([
    subtotal,
    BigInt(input.serviceFeeMinor),
    BigInt(input.shippingCostMinor),
    BigInt(input.customsMinor),
    BigInt(input.taxesMinor),
    BigInt(input.otherChargesMinor),
  ]);
  if (totalMinor <= 0) {
    throw new Error("A quotation must have a positive total.");
  }
  const now = new Date();
  const revisionNumber = quotation.revisionNumber + 1;
  const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
  if (
    expiresAt &&
    (!Number.isFinite(expiresAt.getTime()) || expiresAt <= now)
  ) {
    throw new Error("The quotation expiry must be a future date.");
  }
  const [request] = await db
    .select()
    .from(productRequests)
    .where(eq(productRequests.id, quotation.requestId))
    .limit(1);
  if (!request) throw new Error("Request not found.");

  const itemInsertStatements = lineTotals.map(({ item, total }) =>
    db.insert(quotationItems).values({
      id: crypto.randomUUID(),
      quotationId: input.quotationId,
      requestedProductId: item.requestedProductId,
      description: item.description,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      currencyCode: item.currencyCode,
      lineTotalMinor: Number(total),
    }),
  );
  const requestStatusStatements =
    request.status !== "quotation_prepared"
      ? [
          db
            .update(productRequests)
            .set({ status: "quotation_prepared", updatedAt: now })
            .where(eq(productRequests.id, request.id)),
          db.insert(requestStatusEvents).values({
            id: crypto.randomUUID(),
            requestId: request.id,
            previousStatus: request.status,
            newStatus: "quotation_prepared",
            changedByUserId: session.user.id,
            note: "Quotation revised and returned to draft",
            createdAt: now,
          }),
        ]
      : [];
  await db.batch([
    db
      .delete(quotationItems)
      .where(eq(quotationItems.quotationId, input.quotationId)),
    db
      .update(quotations)
      .set({
        revisionNumber,
        currencyCode: input.currencyCode,
        exchangeRateMinor: null,
        subtotalMinor,
        serviceFeeMinor: input.serviceFeeMinor,
        shippingCostMinor: input.shippingCostMinor,
        customsMinor: input.customsMinor,
        taxesMinor: input.taxesMinor,
        otherChargesMinor: input.otherChargesMinor,
        totalMinor,
        expiresAt,
        termsText: input.termsText,
        status: "draft",
        sentAt: null,
        respondedAt: null,
        updatedAt: now,
      })
      .where(eq(quotations.id, input.quotationId)),
    ...itemInsertStatements,
    db.insert(quotationRevisions).values({
      id: crypto.randomUUID(),
      quotationId: input.quotationId,
      revisionNumber,
      snapshotJson: JSON.stringify({
        subtotalMinor,
        totalMinor,
        currencyCode: input.currencyCode,
      }),
      reason: "تعديل من الإدارة",
      changedByUserId: session.user.id,
      createdAt: now,
    }),
    ...requestStatusStatements,
    db.insert(auditLogs).values({
      id: crypto.randomUUID(),
      actorUserId: session.user.id,
      action: "quotation.updated",
      entityType: "quotation",
      entityId: input.quotationId,
      detailsJson: JSON.stringify({ revisionNumber, totalMinor }),
      createdAt: now,
    }),
  ]);
  redirect(`/admin/quotations/${input.quotationId}`);
}

export async function sendQuotation(formData: FormData) {
  const quotationId = z.string().uuid().parse(formData.get("quotationId"));
  const { db, session } = await getAuthorizedAdminContext([
    "quotations.manage",
  ]);
  if (!session) redirect("/sign-in");

  const [quotation] = await db
    .select()
    .from(quotations)
    .where(eq(quotations.id, quotationId))
    .limit(1);
  if (!quotation) throw new Error("Quotation not found.");
  if (quotation.status !== "draft") {
    throw new Error("Only draft quotations can be sent.");
  }
  const [activeQuotation] = await db
    .select({ id: quotations.id })
    .from(quotations)
    .where(
      and(
        eq(quotations.requestId, quotation.requestId),
        ne(quotations.id, quotationId),
        inArray(quotations.status, [
          "draft",
          "sent",
          "clarification_requested",
          "accepted",
        ]),
      ),
    )
    .limit(1);
  if (activeQuotation) {
    throw new Error(
      "Another active quotation already exists for this request.",
    );
  }
  const [request] = await db
    .select()
    .from(productRequests)
    .where(eq(productRequests.id, quotation.requestId))
    .limit(1);
  if (!request) throw new Error("Request not found.");
  if (quotation.expiresAt && quotation.expiresAt.getTime() <= Date.now()) {
    throw new Error("An expired quotation cannot be sent.");
  }

  const now = new Date();
  await db
    .update(quotations)
    .set({
      status: "sent",
      sentAt: now,
      updatedAt: now,
    })
    .where(eq(quotations.id, quotationId));
  await db
    .update(productRequests)
    .set({ status: "awaiting_customer_approval", updatedAt: now })
    .where(eq(productRequests.id, quotation.requestId));
  await db.insert(requestStatusEvents).values({
    id: crypto.randomUUID(),
    requestId: quotation.requestId,
    previousStatus: request.status,
    newStatus: "awaiting_customer_approval",
    changedByUserId: session.user.id,
    note: "Quotation sent to customer",
    createdAt: now,
  });
  await db.insert(notifications).values({
    id: crypto.randomUUID(),
    userId: request.customerUserId,
    type: "quotation_sent",
    title: "عرض السعر جاهز",
    message: "أصبح عرض السعر الجديد متاحًا للمراجعة.",
    createdAt: now,
  });
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "quotation.sent",
    entityType: "quotation",
    entityId: quotationId,
    createdAt: now,
  });
  redirect(`/admin/quotations/${quotationId}`);
}

export async function replyToQuotation(formData: FormData) {
  const input = z
    .object({
      quotationId: z.string().uuid(),
      message: z.string().trim().min(3).max(2000),
    })
    .parse({
      quotationId: formData.get("quotationId"),
      message: formData.get("message"),
    });
  const { db, session } = await getAuthorizedAdminContext([
    "quotations.manage",
  ]);
  if (!session) redirect("/sign-in");

  const [row] = await db
    .select({ quotation: quotations, request: productRequests })
    .from(quotations)
    .innerJoin(productRequests, eq(quotations.requestId, productRequests.id))
    .where(eq(quotations.id, input.quotationId))
    .limit(1);
  if (!row) throw new Error("Quotation not found.");
  if (row.quotation.status !== "clarification_requested") {
    throw new Error("There is no pending customer clarification.");
  }

  const now = new Date();
  if (row.quotation.expiresAt && row.quotation.expiresAt <= now) {
    throw new Error(
      "This quotation has expired. Revise it with a new expiry before replying.",
    );
  }
  await db.insert(quotationMessages).values({
    id: crypto.randomUUID(),
    quotationId: input.quotationId,
    authorUserId: session.user.id,
    message: input.message,
    customerVisible: true,
    createdAt: now,
  });
  await db
    .update(quotations)
    .set({ status: "sent", updatedAt: now })
    .where(eq(quotations.id, input.quotationId));
  await db
    .update(productRequests)
    .set({ status: "awaiting_customer_approval", updatedAt: now })
    .where(eq(productRequests.id, row.request.id));
  await db.insert(requestStatusEvents).values({
    id: crypto.randomUUID(),
    requestId: row.request.id,
    previousStatus: row.request.status,
    newStatus: "awaiting_customer_approval",
    changedByUserId: session.user.id,
    note: "Quotation clarification answered",
    createdAt: now,
  });
  await db.insert(notifications).values({
    id: crypto.randomUUID(),
    userId: row.request.customerUserId,
    type: "quotation_reply",
    title: "رد على استفسارك",
    message: "أرسلت الإدارة ردًا على استفسارك بخصوص عرض السعر.",
    createdAt: now,
  });
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "quotation.clarification_replied",
    entityType: "quotation",
    entityId: input.quotationId,
    createdAt: now,
  });
  redirect(`/admin/quotations/${input.quotationId}`);
}
