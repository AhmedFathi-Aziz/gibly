import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import { orders, productRequests, quotations, users } from "@/lib/db/schema";
import {
  formatAdminCountry,
  formatAdminDate,
  formatAdminStatus,
} from "@/lib/admin/format";
import { formatMinorAmount } from "@/lib/money";

export const instant = false;

export default async function AdminOrdersPage() {
  await connection();
  const { db } = await getAuthorizedAdminContext([
    "orders.manage",
    "shipments.manage",
  ]);
  const customerOrders = await db
    .select({
      orderId: orders.id,
      quotationId: orders.quotationId,
      status: orders.status,
      createdAt: orders.createdAt,
      customerName: users.name,
      customerEmail: users.email,
      originCountryCode: productRequests.originCountryCode,
      destinationCountryCode: productRequests.destinationCountryCode,
      totalMinor: quotations.totalMinor,
      currencyCode: quotations.currencyCode,
    })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.customerUserId))
    .innerJoin(productRequests, eq(productRequests.id, orders.requestId))
    .innerJoin(quotations, eq(quotations.id, orders.quotationId))
    .orderBy(desc(orders.createdAt));

  return (
    <div>
      <p className="text-sm font-bold text-brand-gold-strong">إدارة الشراء والشحن</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-[-0.035em]">
        الطلبات الشرائية
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        تابع حالات الشراء والشحن والمدفوعات لكل طلب.
      </p>
      {customerOrders.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-border bg-white p-8 text-center">
          <p className="font-bold">لا توجد طلبات شراء حتى الآن</p>
          <p className="mt-2 text-sm text-muted-foreground">
            ستظهر الطلبات بعد قبول العميل لعرض السعر.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4">
          {customerOrders.map((order) => (
            <Link
              key={order.orderId}
              href={`/admin/orders/${order.orderId}`}
              className="rounded-2xl border border-border bg-white p-5 transition-shadow hover:shadow-md"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-bold">{order.customerName}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {order.customerEmail} · طلب شراء {order.orderId.slice(0, 8)}
                  </p>
                  <p className="mt-2 text-sm">
                    {formatAdminCountry(order.originCountryCode)} →{" "}
                    {formatAdminCountry(order.destinationCountryCode)}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    عرض السعر {order.quotationId.slice(0, 8)} ·{" "}
                    {formatMinorAmount(order.totalMinor, order.currencyCode)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatAdminDate(order.createdAt)}
                  </p>
                </div>
                <span className="w-fit shrink-0 rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
                  {formatAdminStatus(order.status)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
