"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import {
  auditLogs,
  notifications,
  productRequests,
  quotationItems,
  quotationRevisions,
  quotations,
  requestStatusEvents,
} from "@/lib/db/schema";
import { parseQuotationItems } from "@/lib/admin/quotation-form";

function calculateQuote(formData: FormData) {
  const items = parseQuotationItems(formData);
  const input = z
    .object({
      quotationId: z.string().uuid(),
      currencyCode: z
        .string()
        .trim()
        .regex(/^[A-Z]{3}$/),
      exchangeRateMinor: z.coerce.number().int().min(1).optional(),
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
      exchangeRateMinor: formData.get("exchangeRateMinor") || undefined,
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
  if (
    !["draft", "sent", "clarification_requested"].includes(quotation.status)
  ) {
    throw new Error("Accepted or rejected quotations cannot be modified.");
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
  const now = new Date();
  const revisionNumber = quotation.revisionNumber + 1;
  const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;

  await db
    .delete(quotationItems)
    .where(eq(quotationItems.quotationId, input.quotationId));
  await db
    .update(quotations)
    .set({
      revisionNumber,
      currencyCode: input.currencyCode,
      exchangeRateMinor: input.exchangeRateMinor,
      subtotalMinor,
      serviceFeeMinor: input.serviceFeeMinor,
      shippingCostMinor: input.shippingCostMinor,
      customsMinor: input.customsMinor,
      taxesMinor: input.taxesMinor,
      otherChargesMinor: input.otherChargesMinor,
      totalMinor,
      expiresAt,
      termsText: input.termsText,
      updatedAt: now,
    })
    .where(eq(quotations.id, input.quotationId));
  for (const { item, total } of lineTotals) {
    await db.insert(quotationItems).values({
      id: crypto.randomUUID(),
      quotationId: input.quotationId,
      description: item.description,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      currencyCode: item.currencyCode,
      lineTotalMinor: Number(total),
    });
  }
  await db.insert(quotationRevisions).values({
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
  });
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "quotation.updated",
    entityType: "quotation",
    entityId: input.quotationId,
    detailsJson: JSON.stringify({ revisionNumber, totalMinor }),
    createdAt: now,
  });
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
  const [request] = await db
    .select()
    .from(productRequests)
    .where(eq(productRequests.id, quotation.requestId))
    .limit(1);
  await db.insert(requestStatusEvents).values({
    id: crypto.randomUUID(),
    requestId: quotation.requestId,
    previousStatus: request?.status ?? null,
    newStatus: "awaiting_customer_approval",
    changedByUserId: session.user.id,
    note: "Quotation sent to customer",
    createdAt: now,
  });
  await db.insert(notifications).values({
    id: crypto.randomUUID(),
    userId: request?.customerUserId,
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
