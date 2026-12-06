import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import {
  orders,
  payments,
  productRequests,
  quotations,
  users,
} from "@/lib/db/schema";
import {
  formatAdminCountry,
  formatAdminDate,
  formatAdminStatus,
} from "@/lib/admin/format";
import { formatMinorAmount } from "@/lib/money";

export default async function AdminOrdersPage() {
  await connection();
  const { db } = await getAuthorizedAdminContext([
    "orders.manage",
    "shipments.manage",
  ]);
  const [customerOrders, pendingPayments] = await Promise.all([
    db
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
      .orderBy(desc(orders.createdAt)),
    db
      .select({ orderId: payments.orderId })
      .from(payments)
      .innerJoin(orders, eq(orders.id, payments.orderId))
      .where(
        and(
          eq(payments.status, "pending"),
          eq(orders.status, "awaiting_payment"),
        ),
      )
      .groupBy(payments.orderId),
  ]);
  const pendingOrderIds = new Set(
    pendingPayments.map((payment) => payment.orderId),
  );
  const acceptedAwaitingPaymentCount = customerOrders.filter(
    (order) => order.status === "awaiting_payment",
  ).length;

  return (
    <div>
      <p className="text-sm font-bold text-brand-gold-strong">
        إدارة الشراء والشحن
      </p>
      <h1 className="mt-2 text-4xl font-semibold tracking-[-0.035em]">
        الطلبات الشرائية
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        تابع حالات الشراء والشحن والمدفوعات لكل طلب.
      </p>
      {acceptedAwaitingPaymentCount > 0 ? (
        <div className="mt-5 flex flex-wrap gap-3">
          <div className="rounded-xl bg-brand-gold-soft px-4 py-3 text-sm font-bold">
            {acceptedAwaitingPaymentCount} طلب بانتظار الدفع بعد موافقة العميل
          </div>
          {pendingPayments.length > 0 ? (
            <div className="rounded-xl bg-emerald-100 px-4 py-3 text-sm font-bold text-emerald-900">
              {pendingPayments.length} إثبات تحويل بانتظار المراجعة
            </div>
          ) : null}
        </div>
      ) : null}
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
                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                  <span className="w-fit rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
                    {order.status === "awaiting_payment"
                      ? "وافق العميل · بانتظار الدفع"
                      : formatAdminStatus(order.status)}
                  </span>
                  {pendingOrderIds.has(order.orderId) ? (
                    <span className="w-fit rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-900">
                      إثبات تحويل بانتظار المراجعة
                    </span>
                  ) : null}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
