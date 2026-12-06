"use server";

import { and, eq, isNull, sum } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/get-session";
import {
  auditLogs,
  orderDocuments,
  orderStatusEvents,
  orders,
  payments,
  quotations,
} from "@/lib/db/schema";

const paymentProofTypes = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

function getPaymentProofExtension(type: string) {
  if (type === "application/pdf") return paymentProofTypes["application/pdf"];
  if (type === "image/jpeg") return paymentProofTypes["image/jpeg"];
  if (type === "image/png") return paymentProofTypes["image/png"];
  if (type === "image/webp") return paymentProofTypes["image/webp"];
  return undefined;
}

export async function submitPaymentProof(formData: FormData) {
  const input = z
    .object({
      orderId: z.string().uuid(),
      providerReference: z.string().trim().min(2).max(200),
    })
    .parse({
      orderId: formData.get("orderId"),
      providerReference: formData.get("providerReference"),
    });
  const proofFile = formData.get("proofFile");
  const fileExtension =
    proofFile instanceof File
      ? getPaymentProofExtension(proofFile.type)
      : undefined;
  if (
    !(proofFile instanceof File) ||
    proofFile.size === 0 ||
    proofFile.size > 10 * 1024 * 1024 ||
    !fileExtension
  ) {
    throw new Error(
      "Upload a non-empty PDF, JPG, PNG, or WebP payment proof up to 10 MB.",
    );
  }

  const { db, env, session } = await getServerSession();
  if (!session) redirect("/sign-in");

  const [row] = await db
    .select({
      order: orders,
      totalMinor: quotations.totalMinor,
      currencyCode: quotations.currencyCode,
    })
    .from(orders)
    .innerJoin(quotations, eq(quotations.id, orders.quotationId))
    .where(
      and(
        eq(orders.id, input.orderId),
        eq(orders.customerUserId, session.user.id),
      ),
    )
    .limit(1);
  if (!row) throw new Error("Order not found.");
  if (row.order.status !== "awaiting_payment") {
    throw new Error(
      "Payment proof can only be submitted while awaiting payment.",
    );
  }

  const [pendingPayment] = await db
    .select({ id: payments.id })
    .from(payments)
    .where(
      and(eq(payments.orderId, row.order.id), eq(payments.status, "pending")),
    )
    .limit(1);
  if (pendingPayment) {
    throw new Error("A payment proof is already waiting for review.");
  }

  const [confirmed] = await db
    .select({ amountMinor: sum(payments.amountMinor) })
    .from(payments)
    .where(
      and(
        eq(payments.orderId, row.order.id),
        eq(payments.status, "confirmed"),
        eq(payments.currencyCode, row.currencyCode),
      ),
    );
  const remainingMinor = row.totalMinor - Number(confirmed?.amountMinor ?? 0);
  if (remainingMinor <= 0) {
    throw new Error("The quotation has already been paid in full.");
  }

  const now = new Date();
  const paymentId = crypto.randomUUID();
  const documentId = crypto.randomUUID();
  const assetKey = `orders/${row.order.id}/payment-proofs/${paymentId}.${fileExtension}`;
  await env.GIBLY_ASSETS.put(assetKey, await proofFile.arrayBuffer(), {
    metadata: { contentType: proofFile.type },
  });

  try {
    await db.batch([
      db.insert(payments).values({
        id: paymentId,
        orderId: row.order.id,
        amountMinor: remainingMinor,
        currencyCode: row.currencyCode,
        status: "pending",
        provider: "manual_transfer",
        providerReference: input.providerReference,
        createdAt: now,
      }),
      db.insert(orderDocuments).values({
        id: documentId,
        orderId: row.order.id,
        paymentId,
        documentType: "payment_proof",
        r2Key: assetKey,
        originalName: proofFile.name.slice(0, 255),
        mimeType: proofFile.type,
        sizeBytes: proofFile.size,
        createdAt: now,
      }),
      db.insert(auditLogs).values({
        id: crypto.randomUUID(),
        actorUserId: session.user.id,
        action: "payment.proof_submitted",
        entityType: "payment",
        entityId: paymentId,
        detailsJson: JSON.stringify({ orderId: row.order.id }),
        createdAt: now,
      }),
    ]);
  } catch (error) {
    await env.GIBLY_ASSETS.delete(assetKey);
    throw error;
  }

  redirect(`/dashboard/orders/${row.order.id}`);
}

export async function confirmOrderReceipt(formData: FormData) {
  const orderId = z.string().uuid().parse(formData.get("orderId"));
  const { db, session } = await getServerSession();
  if (!session) redirect("/sign-in");

  const [order] = await db
    .select()
    .from(orders)
    .where(
      and(eq(orders.id, orderId), eq(orders.customerUserId, session.user.id)),
    )
    .limit(1);
  if (!order) throw new Error("Order not found.");
  if (order.status !== "delivered") {
    throw new Error("Receipt can only be confirmed after delivery.");
  }
  if (order.customerReceivedAt) {
    redirect(`/dashboard/orders/${order.id}`);
  }

  const now = new Date();
  await db
    .update(orders)
    .set({ customerReceivedAt: now, updatedAt: now })
    .where(
      and(
        eq(orders.id, order.id),
        eq(orders.status, "delivered"),
        isNull(orders.customerReceivedAt),
      ),
    );
  await db.insert(orderStatusEvents).values({
    id: crypto.randomUUID(),
    orderId: order.id,
    previousStatus: "delivered",
    newStatus: "delivered",
    changedByUserId: session.user.id,
    note: "Customer confirmed receipt",
    createdAt: now,
  });
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "order.receipt_confirmed",
    entityType: "order",
    entityId: order.id,
    createdAt: now,
  });
  redirect(`/dashboard/orders/${order.id}`);
}
