"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/get-session";
import {
  auditLogs,
  notifications,
  orders,
  orderItems,
  orderStatusEvents,
  productRequests,
  quotationItems,
  quotationMessages,
  quotations,
  requestStatusEvents,
} from "@/lib/db/schema";

async function getOwnedQuotation(quotationId: string) {
  const context = await getServerSession();
  if (!context.session) redirect("/sign-in");

  const [row] = await context.db
    .select({
      quotation: quotations,
      request: productRequests,
    })
    .from(quotations)
    .innerJoin(productRequests, eq(quotations.requestId, productRequests.id))
    .where(
      and(
        eq(quotations.id, quotationId),
        eq(productRequests.customerUserId, context.session.user.id),
      ),
    )
    .limit(1);

  if (!row) {
    redirect("/dashboard/quotations");
  }

  return { ...context, quotation: row.quotation, request: row.request };
}

export async function acceptQuotation(formData: FormData) {
  const quotationId = z.string().uuid().parse(formData.get("quotationId"));
  const { db, session, quotation, request } =
    await getOwnedQuotation(quotationId);
  if (!session) redirect("/sign-in");

  const [existingOrder] = await db
    .select({ id: orders.id, quotationId: orders.quotationId })
    .from(orders)
    .where(eq(orders.requestId, request.id))
    .limit(1);
  if (existingOrder?.quotationId === quotationId) {
    redirect(`/dashboard/orders/${existingOrder.id}`);
  }
  if (existingOrder) {
    throw new Error(
      "Another quotation for this request has already been accepted.",
    );
  }
  if (quotation.status !== "sent") {
    throw new Error("This quotation cannot be accepted in its current state.");
  }

  const now = new Date();
  if (quotation.expiresAt && quotation.expiresAt.getTime() <= now.getTime()) {
    throw new Error("This quotation has expired.");
  }
  const orderId = crypto.randomUUID();
  const items = await db
    .select()
    .from(quotationItems)
    .where(eq(quotationItems.quotationId, quotationId));
  const orderItemInsert =
    items.length > 0
      ? [
          db.insert(orderItems).values(
            items.map((item) => ({
              id: crypto.randomUUID(),
              orderId,
              requestedProductId: item.requestedProductId,
              description: item.description,
              quantity: item.quantity,
            })),
          ),
        ]
      : [];

  await db.batch([
    db
      .update(quotations)
      .set({
        status: "accepted",
        respondedAt: now,
        updatedAt: now,
      })
      .where(eq(quotations.id, quotationId)),
    db.insert(orders).values({
      id: orderId,
      requestId: request.id,
      quotationId,
      customerUserId: session.user.id,
      status: "awaiting_payment",
      createdAt: now,
      updatedAt: now,
    }),
    db.insert(orderStatusEvents).values({
      id: crypto.randomUUID(),
      orderId,
      previousStatus: null,
      newStatus: "awaiting_payment",
      changedByUserId: session.user.id,
      note: "Created after customer accepted quotation",
      createdAt: now,
    }),
    ...orderItemInsert,
    db
      .update(productRequests)
      .set({ status: "awaiting_payment", updatedAt: now })
      .where(eq(productRequests.id, request.id)),
    db.insert(requestStatusEvents).values({
      id: crypto.randomUUID(),
      requestId: request.id,
      previousStatus: request.status,
      newStatus: "awaiting_payment",
      changedByUserId: session.user.id,
      note: "Quotation accepted",
      createdAt: now,
    }),
    db.insert(notifications).values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      type: "quotation_accepted",
      title: "Quotation accepted",
      message:
        "Your quotation was accepted. The team will record your manual payment once received.",
      createdAt: now,
    }),
    db.insert(auditLogs).values({
      id: crypto.randomUUID(),
      actorUserId: session.user.id,
      action: "quotation.accepted",
      entityType: "quotation",
      entityId: quotationId,
      createdAt: now,
    }),
  ]);

  redirect(`/dashboard/orders/${orderId}`);
}

export async function rejectQuotation(formData: FormData) {
  const quotationId = z.string().uuid().parse(formData.get("quotationId"));
  const { db, session, quotation, request } =
    await getOwnedQuotation(quotationId);
  if (!session) redirect("/sign-in");

  if (!["sent", "clarification_requested"].includes(quotation.status)) {
    throw new Error("This quotation cannot be rejected in its current state.");
  }

  const now = new Date();
  await db
    .update(quotations)
    .set({
      status: "rejected",
      respondedAt: now,
      updatedAt: now,
    })
    .where(eq(quotations.id, quotationId));
  await db
    .update(productRequests)
    .set({ status: "quotation_rejected", updatedAt: now })
    .where(eq(productRequests.id, request.id));
  await db.insert(requestStatusEvents).values({
    id: crypto.randomUUID(),
    requestId: request.id,
    previousStatus: request.status,
    newStatus: "quotation_rejected",
    changedByUserId: session.user.id,
    note: "Quotation rejected by customer",
    createdAt: now,
  });
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "quotation.rejected",
    entityType: "quotation",
    entityId: quotationId,
    createdAt: now,
  });

  redirect("/dashboard/quotations");
}

export async function clarifyQuotation(formData: FormData) {
  const input = z
    .object({
      quotationId: z.string().uuid(),
      message: z.string().trim().min(3).max(2000),
    })
    .parse({
      quotationId: formData.get("quotationId"),
      message: formData.get("message"),
    });
  const { db, session, quotation, request } = await getOwnedQuotation(
    input.quotationId,
  );
  if (!session) redirect("/sign-in");

  if (quotation.status !== "sent") {
    throw new Error("Clarification is only available for sent quotations.");
  }
  if (quotation.expiresAt && quotation.expiresAt.getTime() <= Date.now()) {
    throw new Error("An expired quotation cannot be clarified.");
  }

  const now = new Date();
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
    .set({
      status: "clarification_requested",
      updatedAt: now,
    })
    .where(eq(quotations.id, input.quotationId));
  await db
    .update(productRequests)
    .set({ status: "quotation_clarification", updatedAt: now })
    .where(eq(productRequests.id, request.id));
  await db.insert(requestStatusEvents).values({
    id: crypto.randomUUID(),
    requestId: request.id,
    previousStatus: request.status,
    newStatus: "quotation_clarification",
    changedByUserId: session.user.id,
    note: "Customer requested clarification",
    createdAt: now,
  });
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "quotation.clarification_requested",
    entityType: "quotation",
    entityId: input.quotationId,
    createdAt: now,
  });

  redirect(`/dashboard/quotations/${input.quotationId}`);
}
