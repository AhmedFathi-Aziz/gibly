"use server";

import { and, eq, sum } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import {
  auditLogs,
  notifications,
  orderDocuments,
  orderItems,
  orders,
  orderStatusEvents,
  payments,
  quotations,
  shipments,
  shipmentTrackingEvents,
} from "@/lib/db/schema";
import { canTransitionOrderStatus, isOrderStatus } from "@/lib/orders/status";
import { calculatePaymentConfirmation } from "@/lib/payments";

export async function updateOrderStatus(formData: FormData) {
  const input = z
    .object({
      orderId: z.string().uuid(),
      status: z.enum([
        "awaiting_payment",
        "purchasing",
        "purchased",
        "preparing_shipment",
        "shipped",
        "in_transit",
        "customs_clearance",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ]),
      note: z.string().trim().max(2000).optional(),
    })
    .parse({
      orderId: formData.get("orderId"),
      status: formData.get("status"),
      note: formData.get("note") || undefined,
    });
  const { db, session } = await getAuthorizedAdminContext(["orders.manage"]);
  if (!session) redirect("/sign-in");

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, input.orderId))
    .limit(1);
  if (!order) throw new Error("Order not found.");
  if (!isOrderStatus(order.status)) {
    throw new Error(`Unknown order status: ${order.status}.`);
  }
  if (!canTransitionOrderStatus(order.status, input.status)) {
    throw new Error(
      `Invalid order status transition: ${order.status} to ${input.status}.`,
    );
  }
  if (
    [
      "preparing_shipment",
      "shipped",
      "in_transit",
      "customs_clearance",
      "out_for_delivery",
      "delivered",
    ].includes(input.status)
  ) {
    throw new Error("Update shipment statuses through the shipment form.");
  }
  if (order.status === input.status) {
    redirect(`/admin/orders/${input.orderId}`);
  }
  if (order.status === "awaiting_payment" && input.status === "purchasing") {
    const [quote] = await db
      .select({
        totalMinor: quotations.totalMinor,
        currencyCode: quotations.currencyCode,
      })
      .from(quotations)
      .where(eq(quotations.id, order.quotationId))
      .limit(1);
    if (!quote) throw new Error("Quotation not found.");
    const [confirmed] = await db
      .select({ amountMinor: sum(payments.amountMinor) })
      .from(payments)
      .where(
        and(
          eq(payments.orderId, order.id),
          eq(payments.status, "confirmed"),
          eq(payments.currencyCode, quote.currencyCode),
        ),
      );
    if (Number(confirmed?.amountMinor ?? 0) < quote.totalMinor) {
      throw new Error(
        "The full quotation amount must be confirmed before purchasing.",
      );
    }
  }
  const now = new Date();
  await db
    .update(orders)
    .set({ status: input.status, updatedAt: now })
    .where(eq(orders.id, input.orderId));
  await db.insert(orderStatusEvents).values({
    id: crypto.randomUUID(),
    orderId: input.orderId,
    previousStatus: order.status,
    newStatus: input.status,
    changedByUserId: session.user.id,
    note: input.note,
    createdAt: now,
  });
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "order.status_updated",
    entityType: "order",
    entityId: input.orderId,
    detailsJson: JSON.stringify({
      previousStatus: order.status,
      newStatus: input.status,
    }),
    createdAt: now,
  });
  redirect(`/admin/orders/${input.orderId}`);
}

export async function updatePurchasing(formData: FormData) {
  const input = z
    .object({
      orderId: z.string().uuid(),
      itemId: z.string().uuid(),
      purchaseUnitCostMinor: z.coerce.number().int().min(0),
      purchaseCurrencyCode: z
        .string()
        .trim()
        .regex(/^[A-Z]{3}$/),
    })
    .parse({
      orderId: formData.get("orderId"),
      itemId: formData.get("itemId"),
      purchaseUnitCostMinor: formData.get("purchaseUnitCostMinor"),
      purchaseCurrencyCode: String(
        formData.get("purchaseCurrencyCode") ?? "",
      ).toUpperCase(),
    });
  const { db, session, env } = await getAuthorizedAdminContext([
    "orders.manage",
  ]);
  if (!session) redirect("/sign-in");

  const [matchingItem] = await db
    .select({ id: orderItems.id })
    .from(orderItems)
    .where(
      and(
        eq(orderItems.id, input.itemId),
        eq(orderItems.orderId, input.orderId),
      ),
    )
    .limit(1);
  if (!matchingItem) {
    throw new Error("The purchase item does not belong to this order.");
  }

  await db
    .update(orderItems)
    .set({
      purchaseUnitCostMinor: input.purchaseUnitCostMinor,
      purchaseCurrencyCode: input.purchaseCurrencyCode,
    })
    .where(
      and(
        eq(orderItems.id, input.itemId),
        eq(orderItems.orderId, input.orderId),
      ),
    );
  const invoiceFile = formData.get("invoiceFile");
  if (invoiceFile instanceof File) {
    if (
      invoiceFile.size > 10 * 1024 * 1024 ||
      !["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(
        invoiceFile.type,
      )
    ) {
      throw new Error(
        "Purchase invoices must be PDF, JPG, PNG, or WebP and 10 MB or smaller.",
      );
    }
    const extension =
      invoiceFile.type === "application/pdf"
        ? "pdf"
        : invoiceFile.type === "image/png"
          ? "png"
          : invoiceFile.type === "image/webp"
            ? "webp"
            : "jpg";
    const assetKey = `orders/${input.orderId}/purchase-invoices/${crypto.randomUUID()}.${extension}`;
    await env.GIBLY_ASSETS.put(assetKey, await invoiceFile.arrayBuffer(), {
      metadata: { contentType: invoiceFile.type },
    });
    await db.insert(orderDocuments).values({
      id: crypto.randomUUID(),
      orderId: input.orderId,
      documentType: "purchase_invoice",
      r2Key: assetKey,
      originalName: invoiceFile.name,
      mimeType: invoiceFile.type,
      sizeBytes: invoiceFile.size,
      createdAt: new Date(),
    });
  }
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "order.purchase_cost_updated",
    entityType: "order",
    entityId: input.orderId,
    createdAt: new Date(),
  });
  redirect(`/admin/orders/${input.orderId}`);
}

export async function updateShipment(formData: FormData) {
  const input = z
    .object({
      orderId: z.string().uuid(),
      providerName: z.string().trim().min(2).max(200),
      trackingNumber: z.string().trim().min(2).max(200),
      status: z.enum([
        "preparing_shipment",
        "shipped",
        "in_transit",
        "customs_clearance",
        "out_for_delivery",
        "delivered",
      ]),
      description: z.string().trim().min(3).max(2000),
      location: z.string().trim().max(200).optional(),
      customerVisible: z.boolean(),
    })
    .parse({
      orderId: formData.get("orderId"),
      providerName: formData.get("providerName"),
      trackingNumber: formData.get("trackingNumber"),
      status: formData.get("status"),
      description: formData.get("description"),
      location: formData.get("location") || undefined,
      customerVisible: formData.get("customerVisible") === "on",
    });
  const { db, session } = await getAuthorizedAdminContext(["shipments.manage"]);
  if (!session) redirect("/sign-in");

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, input.orderId))
    .limit(1);
  if (!order) throw new Error("Order not found.");
  if (!isOrderStatus(order.status)) {
    throw new Error(`Unknown order status: ${order.status}.`);
  }
  if (!canTransitionOrderStatus(order.status, input.status)) {
    throw new Error(
      `Invalid shipment transition: ${order.status} to ${input.status}.`,
    );
  }

  const now = new Date();
  const [existing] = await db
    .select()
    .from(shipments)
    .where(eq(shipments.orderId, input.orderId))
    .limit(1);
  let shipmentId = existing?.id;
  if (shipmentId) {
    await db
      .update(shipments)
      .set({
        providerName: input.providerName,
        trackingNumber: input.trackingNumber,
        status: input.status,
        shippedAt:
          input.status === "shipped"
            ? (existing?.shippedAt ?? now)
            : existing?.shippedAt,
        deliveredAt:
          input.status === "delivered"
            ? (existing?.deliveredAt ?? now)
            : existing?.deliveredAt,
        updatedAt: now,
      })
      .where(eq(shipments.id, shipmentId));
  } else {
    shipmentId = crypto.randomUUID();
    await db.insert(shipments).values({
      id: shipmentId,
      orderId: input.orderId,
      providerName: input.providerName,
      trackingNumber: input.trackingNumber,
      status: input.status,
      shippedAt: input.status === "shipped" ? now : null,
      deliveredAt: input.status === "delivered" ? now : null,
      createdAt: now,
      updatedAt: now,
    });
  }
  await db.insert(shipmentTrackingEvents).values({
    id: crypto.randomUUID(),
    shipmentId,
    status: input.status,
    description: input.description,
    location: input.location,
    eventAt: now,
    customerVisible: input.customerVisible,
  });
  if (order.status !== input.status) {
    await db
      .update(orders)
      .set({ status: input.status, updatedAt: now })
      .where(eq(orders.id, order.id));
    await db.insert(orderStatusEvents).values({
      id: crypto.randomUUID(),
      orderId: order.id,
      previousStatus: order.status,
      newStatus: input.status,
      changedByUserId: session.user.id,
      note: input.description,
      createdAt: now,
    });
  }
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "shipment.updated",
    entityType: "shipment",
    entityId: shipmentId,
    createdAt: now,
  });
  redirect(`/admin/orders/${input.orderId}`);
}

export async function recordPayment(formData: FormData) {
  const input = z
    .object({
      orderId: z.string().uuid(),
      amountMinor: z.coerce.number().int().min(1),
      currencyCode: z
        .string()
        .trim()
        .regex(/^[A-Z]{3}$/),
      status: z.enum(["pending", "failed", "confirmed"]),
      provider: z.string().trim().max(200).optional(),
      providerReference: z.string().trim().max(500).optional(),
    })
    .parse({
      orderId: formData.get("orderId"),
      amountMinor: formData.get("amountMinor"),
      currencyCode: String(formData.get("currencyCode") ?? "").toUpperCase(),
      status: formData.get("status"),
      provider: formData.get("provider") || undefined,
      providerReference: formData.get("providerReference") || undefined,
    });
  const { db, session } = await getAuthorizedAdminContext(["payments.manage"]);
  if (!session) redirect("/sign-in");

  const [orderDetails] = await db
    .select({
      status: orders.status,
      totalMinor: quotations.totalMinor,
      currencyCode: quotations.currencyCode,
    })
    .from(orders)
    .innerJoin(quotations, eq(quotations.id, orders.quotationId))
    .where(eq(orders.id, input.orderId))
    .limit(1);
  if (!orderDetails) throw new Error("Order not found.");
  if (orderDetails.status !== "awaiting_payment") {
    throw new Error("Payments can only be recorded while awaiting payment.");
  }
  if (
    input.amountMinor < 1 ||
    input.currencyCode !== orderDetails.currencyCode
  ) {
    throw new Error("Payment must be positive and use the quotation currency.");
  }
  const [confirmed] = await db
    .select({ amountMinor: sum(payments.amountMinor) })
    .from(payments)
    .where(
      and(
        eq(payments.orderId, input.orderId),
        eq(payments.status, "confirmed"),
        eq(payments.currencyCode, orderDetails.currencyCode),
      ),
    );
  const confirmedTotal = Number(confirmed?.amountMinor ?? 0);
  const paymentConfirmation =
    input.status === "confirmed"
      ? calculatePaymentConfirmation({
          quotationTotalMinor: orderDetails.totalMinor,
          confirmedTotalMinor: confirmedTotal,
          paymentAmountMinor: input.amountMinor,
        })
      : null;

  const now = new Date();
  await db.insert(payments).values({
    id: crypto.randomUUID(),
    orderId: input.orderId,
    amountMinor: input.amountMinor,
    currencyCode: input.currencyCode,
    status: input.status,
    provider: input.provider,
    providerReference: input.providerReference,
    paidAt: input.status === "confirmed" ? now : null,
    createdAt: now,
  });
  if (paymentConfirmation?.isFullyPaid) {
    await db
      .update(orders)
      .set({ status: "purchasing", updatedAt: now })
      .where(eq(orders.id, input.orderId));
    await db.insert(orderStatusEvents).values({
      id: crypto.randomUUID(),
      orderId: input.orderId,
      previousStatus: "awaiting_payment",
      newStatus: "purchasing",
      changedByUserId: session.user.id,
      note: "Full manual payment confirmed",
      createdAt: now,
    });
  }
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "payment.recorded",
    entityType: "order",
    entityId: input.orderId,
    detailsJson: JSON.stringify({
      amountMinor: input.amountMinor,
      currencyCode: input.currencyCode,
      status: input.status,
    }),
    createdAt: now,
  });
  redirect(`/admin/orders/${input.orderId}`);
}

export async function reviewPaymentProof(formData: FormData) {
  const input = z
    .object({
      orderId: z.string().uuid(),
      paymentId: z.string().uuid(),
      decision: z.enum(["confirmed", "failed"]),
    })
    .parse({
      orderId: formData.get("orderId"),
      paymentId: formData.get("paymentId"),
      decision: formData.get("decision"),
    });
  const { db, session } = await getAuthorizedAdminContext(["payments.manage"]);
  if (!session) redirect("/sign-in");

  const [record] = await db
    .select({
      payment: payments,
      orderStatus: orders.status,
      customerUserId: orders.customerUserId,
      totalMinor: quotations.totalMinor,
      quoteCurrencyCode: quotations.currencyCode,
    })
    .from(payments)
    .innerJoin(orders, eq(orders.id, payments.orderId))
    .innerJoin(quotations, eq(quotations.id, orders.quotationId))
    .where(
      and(
        eq(payments.id, input.paymentId),
        eq(payments.orderId, input.orderId),
      ),
    )
    .limit(1);
  if (!record) throw new Error("Payment not found for this order.");
  if (record.payment.status !== "pending") {
    throw new Error("This payment has already been reviewed.");
  }
  if (record.orderStatus !== "awaiting_payment") {
    throw new Error("This order is no longer awaiting payment.");
  }
  if (record.payment.currencyCode !== record.quoteCurrencyCode) {
    throw new Error("Payment currency does not match the quotation.");
  }

  const [confirmed] = await db
    .select({ amountMinor: sum(payments.amountMinor) })
    .from(payments)
    .where(
      and(
        eq(payments.orderId, input.orderId),
        eq(payments.status, "confirmed"),
        eq(payments.currencyCode, record.quoteCurrencyCode),
      ),
    );
  const confirmedTotal = Number(confirmed?.amountMinor ?? 0);
  const paymentConfirmation =
    input.decision === "confirmed"
      ? calculatePaymentConfirmation({
          quotationTotalMinor: record.totalMinor,
          confirmedTotalMinor: confirmedTotal,
          paymentAmountMinor: record.payment.amountMinor,
        })
      : null;

  const now = new Date();
  const fullPaymentConfirmed = paymentConfirmation?.isFullyPaid ?? false;
  const decisionMessage =
    input.decision === "confirmed"
      ? fullPaymentConfirmed
        ? "Your payment was confirmed. The order is now being purchased."
        : "Your payment was confirmed. The remaining balance is still due."
      : "Your payment proof was rejected. Please contact the Gibly team and submit a new proof.";
  await db.batch([
    db
      .update(payments)
      .set({
        status: input.decision,
        paidAt: input.decision === "confirmed" ? now : null,
      })
      .where(
        and(eq(payments.id, input.paymentId), eq(payments.status, "pending")),
      ),
    ...(fullPaymentConfirmed && input.decision === "confirmed"
      ? [
          db
            .update(orders)
            .set({ status: "purchasing", updatedAt: now })
            .where(
              and(
                eq(orders.id, input.orderId),
                eq(orders.status, "awaiting_payment"),
              ),
            ),
          db.insert(orderStatusEvents).values({
            id: crypto.randomUUID(),
            orderId: input.orderId,
            previousStatus: "awaiting_payment",
            newStatus: "purchasing",
            changedByUserId: session.user.id,
            note: "Full payment proof confirmed",
            createdAt: now,
          }),
        ]
      : []),
    db.insert(notifications).values({
      id: crypto.randomUUID(),
      userId: record.customerUserId,
      type:
        input.decision === "confirmed"
          ? "payment_confirmed"
          : "payment_proof_rejected",
      title:
        input.decision === "confirmed"
          ? "Payment confirmed"
          : "Payment proof needs attention",
      message: decisionMessage,
      createdAt: now,
    }),
    db.insert(auditLogs).values({
      id: crypto.randomUUID(),
      actorUserId: session.user.id,
      action:
        input.decision === "confirmed"
          ? "payment.proof_confirmed"
          : "payment.proof_rejected",
      entityType: "payment",
      entityId: input.paymentId,
      detailsJson: JSON.stringify({ orderId: input.orderId }),
      createdAt: now,
    }),
  ]);
  redirect(`/admin/orders/${input.orderId}`);
}
