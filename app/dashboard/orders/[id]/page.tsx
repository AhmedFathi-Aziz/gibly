import Link from "next/link";
import { and, asc, desc, eq } from "drizzle-orm";
import { getServerSession } from "@/lib/auth/get-session";
import { connection } from "next/server";
import {
  orders,
  orderItems,
  orderStatusEvents,
  payments,
  shipments,
  shipmentTrackingEvents,
} from "@/lib/db/schema";
import { formatMinorAmount } from "@/lib/money";
import { formatStatus } from "@/lib/status";
import { confirmOrderReceipt } from "./actions";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const { db, session } = await getServerSession();
  if (!session) return null;

  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, id), eq(orders.customerUserId, session.user.id)))
    .limit(1);

  if (!order) {
    return (
      <main className="grid min-h-screen place-items-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Order not found</h1>
          <Link
            href="/dashboard/orders"
            className="mt-4 inline-block font-bold text-brand-gold-strong"
          >
            Back to orders
          </Link>
        </div>
      </main>
    );
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));
  const statusTimeline = await db
    .select()
    .from(orderStatusEvents)
    .where(eq(orderStatusEvents.orderId, order.id))
    .orderBy(desc(orderStatusEvents.createdAt));
  const customerPayments = await db
    .select()
    .from(payments)
    .where(eq(payments.orderId, order.id));
  const shipmentRows = await db
    .select()
    .from(shipments)
    .where(eq(shipments.orderId, order.id));
  const trackingEvents = shipmentRows.length
    ? await db
        .select()
        .from(shipmentTrackingEvents)
        .where(
          and(
            eq(shipmentTrackingEvents.shipmentId, shipmentRows[0].id),
            eq(shipmentTrackingEvents.customerVisible, true),
          ),
        )
        .orderBy(asc(shipmentTrackingEvents.eventAt))
    : [];

  return (
    <main className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard/orders"
          className="text-sm font-bold text-brand-gold-strong"
        >
          ← Orders
        </Link>
        <div className="mt-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
              Order {order.id.slice(0, 8)}
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-0.035em]">
              Order tracking
            </h1>
          </div>
          <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
            {formatStatus(order.customerReceivedAt ? "received" : order.status)}
          </span>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
          <div className="space-y-6">
            <section className="rounded-3xl border border-border bg-white p-6">
              <h2 className="text-xl font-bold">Order timeline</h2>
              {statusTimeline.length === 0 ? (
                <p className="mt-5 text-sm text-muted-foreground">
                  No status events have been recorded.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {statusTimeline.map((event) => (
                    <div
                      key={event.id}
                      className="border-l-2 border-brand-gold pl-4"
                    >
                      <p className="text-sm font-bold">
                        {formatStatus(event.newStatus)}
                      </p>
                      {event.note ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {event.note}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {order.status === "delivered" ? (
              <section className="rounded-3xl border border-border bg-white p-6">
                {order.customerReceivedAt ? (
                  <p className="text-sm font-bold text-green-700">
                    You confirmed receipt on{" "}
                    {new Date(order.customerReceivedAt).toLocaleString()}.
                  </p>
                ) : (
                  <>
                    <h2 className="text-lg font-bold">
                      Did you receive your order?
                    </h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Confirm receipt to close the order.
                    </p>
                    <form action={confirmOrderReceipt} className="mt-4">
                      <input type="hidden" name="orderId" value={order.id} />
                      <button
                        type="submit"
                        className="h-10 rounded-full bg-brand-gold px-5 text-sm font-bold"
                      >
                        Confirm receipt
                      </button>
                    </form>
                  </>
                )}
              </section>
            ) : null}

            <section className="rounded-3xl border border-border bg-white p-6">
              <h2 className="text-xl font-bold">Shipment</h2>
              {shipmentRows.length === 0 ? (
                <p className="mt-5 text-sm text-muted-foreground">
                  Shipment information will appear after Gibly creates it.
                </p>
              ) : (
                <div className="mt-5">
                  {shipmentRows.map((shipment) => (
                    <div key={shipment.id}>
                      <p className="text-sm font-bold">
                        {shipment.providerName ?? "Provider pending"}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Tracking: {shipment.trackingNumber ?? "Pending"}
                      </p>
                    </div>
                  ))}
                  {trackingEvents.map((event) => (
                    <div
                      key={event.id}
                      className="mt-4 border-l-2 border-brand-gold pl-4"
                    >
                      <p className="text-sm font-bold">
                        {formatStatus(event.status)}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {event.description}
                      </p>
                      {event.location ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {event.location}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-3xl border border-border bg-white p-6">
              <h2 className="text-lg font-bold">Items</h2>
              {items.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  No item details have been recorded.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="text-sm">
                      <p className="font-bold">{item.description}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Quantity {item.quantity}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-border bg-white p-6">
              <h2 className="text-lg font-bold">Payments</h2>
              {customerPayments.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Payment is arranged directly with the Gibly team. The order
                  will move to purchasing after the team confirms the full
                  payment.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {customerPayments.map((payment) => (
                    <div key={payment.id} className="text-sm">
                      <p className="font-bold">
                        {formatMinorAmount(
                          payment.amountMinor,
                          payment.currencyCode,
                        )}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatStatus(payment.status)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
