"use server";

import { and, eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import {
  auditLogs,
  productRequests,
  quotationItems,
  quotationRevisions,
  quotations,
  requestedProducts,
  requestStatusEvents,
} from "@/lib/db/schema";
import { parseQuotationItems } from "@/lib/admin/quotation-form";

function safeMinorSum(parts: bigint[]) {
  const total = parts.reduce((sum, part) => sum + part, BigInt(0));
  if (total < BigInt(0) || total > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Quotation total exceeds the supported integer range.");
  }
  return Number(total);
}

export async function createQuotation(formData: FormData) {
  const items = parseQuotationItems(formData);
  const input = z
    .object({
      requestId: z.string().uuid(),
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
      requestId: formData.get("requestId"),
      currencyCode: String(formData.get("currencyCode") ?? "").toUpperCase(),
      serviceFeeMinor: formData.get("serviceFeeMinor"),
      shippingCostMinor: formData.get("shippingCostMinor"),
      customsMinor: formData.get("customsMinor"),
      taxesMinor: formData.get("taxesMinor"),
      otherChargesMinor: formData.get("otherChargesMinor"),
      termsText: formData.get("termsText") || undefined,
      expiresAt: formData.get("expiresAt") || undefined,
    });

  const { db, session } = await getAuthorizedAdminContext([
    "quotations.manage",
  ]);
  if (!session) redirect("/sign-in");

  const [request] = await db
    .select()
    .from(productRequests)
    .where(eq(productRequests.id, input.requestId))
    .limit(1);
  if (!request) throw new Error("Request not found.");
  if (
    !["request_submitted", "under_review", "quotation_rejected"].includes(
      request.status,
    )
  ) {
    throw new Error("This request is not available for a new quotation.");
  }

  const [existingQuotation] = await db
    .select({ id: quotations.id })
    .from(quotations)
    .where(
      and(
        eq(quotations.requestId, request.id),
        inArray(quotations.status, [
          "draft",
          "sent",
          "clarification_requested",
          "accepted",
        ]),
      ),
    )
    .limit(1);
  if (existingQuotation) {
    throw new Error("This request already has an active quotation.");
  }

  if (items.some((item) => item.currencyCode !== input.currencyCode)) {
    throw new Error("Every quotation item must use the quotation currency.");
  }
  const requestedProductIds = items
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
          eq(requestedProducts.requestId, request.id),
          inArray(requestedProducts.id, requestedProductIds),
        ),
      );
    if (linkedProducts.length !== requestedProductIds.length) {
      throw new Error(
        "A quotation item references a product from another request.",
      );
    }
  }

  const itemParts = items.map(
    (item) => BigInt(item.unitPriceMinor) * BigInt(item.quantity),
  );
  const subtotalMinor = safeMinorSum(itemParts);
  const totalMinor = safeMinorSum([
    BigInt(subtotalMinor),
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
  const quotationId = crypto.randomUUID();
  const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
  if (
    expiresAt &&
    (!Number.isFinite(expiresAt.getTime()) || expiresAt <= now)
  ) {
    throw new Error("The quotation expiry must be a future date.");
  }

  await db.insert(quotations).values({
    id: quotationId,
    requestId: input.requestId,
    revisionNumber: 1,
    status: "draft",
    currencyCode: input.currencyCode,
    subtotalMinor,
    serviceFeeMinor: input.serviceFeeMinor,
    shippingCostMinor: input.shippingCostMinor,
    customsMinor: input.customsMinor,
    taxesMinor: input.taxesMinor,
    otherChargesMinor: input.otherChargesMinor,
    totalMinor,
    expiresAt,
    termsText: input.termsText,
    createdAt: now,
    updatedAt: now,
  });

  for (const item of items) {
    const lineTotalBig = BigInt(item.unitPriceMinor) * BigInt(item.quantity);
    if (lineTotalBig > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error("A quotation line total exceeds the supported range.");
    }
    const lineTotalMinor = Number(lineTotalBig);
    await db.insert(quotationItems).values({
      id: crypto.randomUUID(),
      quotationId,
      requestedProductId: item.requestedProductId,
      description: item.description,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      currencyCode: item.currencyCode,
      lineTotalMinor,
    });
  }

  await db.insert(quotationRevisions).values({
    id: crypto.randomUUID(),
    quotationId,
    revisionNumber: 1,
    snapshotJson: JSON.stringify({
      subtotalMinor,
      totalMinor,
      currencyCode: input.currencyCode,
    }),
    reason: "إنشاء العرض لأول مرة",
    changedByUserId: session.user.id,
    createdAt: now,
  });
  await db
    .update(productRequests)
    .set({ status: "quotation_prepared", updatedAt: now })
    .where(eq(productRequests.id, input.requestId));
  await db.insert(requestStatusEvents).values({
    id: crypto.randomUUID(),
    requestId: input.requestId,
    previousStatus: request.status,
    newStatus: "quotation_prepared",
    changedByUserId: session.user.id,
    note: "تم إعداد مسودة عرض السعر",
    createdAt: now,
  });
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "quotation.created",
    entityType: "quotation",
    entityId: quotationId,
    detailsJson: JSON.stringify({
      requestId: input.requestId,
      totalMinor,
      currencyCode: input.currencyCode,
    }),
    createdAt: now,
  });

  redirect(`/admin/quotations/${quotationId}`);
}
