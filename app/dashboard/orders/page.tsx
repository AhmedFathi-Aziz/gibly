import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getServerSession } from "@/lib/auth/get-session";
import { connection } from "next/server";
import { orders } from "@/lib/db/schema";
import { formatStatus } from "@/lib/status";

export default async function OrdersPage() {
  await connection();
  const { db, session } = await getServerSession();
  if (!session) return null;

  const customerOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.customerUserId, session.user.id))
    .orderBy(desc(orders.createdAt));

  return (
    <main className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard"
          className="text-sm font-bold text-brand-gold-strong"
        >
          ← Dashboard
        </Link>
        <h1 className="mt-5 text-4xl font-semibold tracking-[-0.035em]">
          Orders
        </h1>
        {customerOrders.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-border bg-white p-8 text-center">
            <p className="text-sm text-muted-foreground">
              No orders yet. Accept an approved quotation to begin an order.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4">
            {customerOrders.map((order) => (
              <Link
                key={order.id}
                href={`/dashboard/orders/${order.id}`}
                className="rounded-2xl border border-border bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold">Order {order.id.slice(0, 8)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Quotation {order.quotationId.slice(0, 8)}
                    </p>
                  </div>
                  <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
                    {formatStatus(
                      order.customerReceivedAt ? "received" : order.status,
                    )}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
