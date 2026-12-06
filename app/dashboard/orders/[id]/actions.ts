"use server";

import { and, eq, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/get-session";
import { auditLogs, orderStatusEvents, orders } from "@/lib/db/schema";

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
