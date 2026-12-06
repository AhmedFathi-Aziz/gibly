import { desc, eq, sum } from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import { orders, payments, refunds, users } from "@/lib/db/schema";
import { formatMinorAmount } from "@/lib/money";
import { formatAdminDate, formatAdminStatus } from "@/lib/admin/format";

export const instant = false;

export default async function AdminFinancePage() {
  await connection();
  const { db } = await getAuthorizedAdminContext([
    "payments.manage",
    "reporting.read",
  ]);
  const confirmedByCurrency = await db
    .select({
      currencyCode: payments.currencyCode,
      totalMinor: sum(payments.amountMinor),
    })
    .from(payments)
    .where(eq(payments.status, "confirmed"))
    .groupBy(payments.currencyCode);
  const refundedByCurrency = await db
    .select({
      currencyCode: refunds.currencyCode,
      totalMinor: sum(refunds.amountMinor),
    })
    .from(refunds)
    .groupBy(refunds.currencyCode);
  const recentPayments = await db
    .select({
      id: payments.id,
      orderId: payments.orderId,
      amountMinor: payments.amountMinor,
      currencyCode: payments.currencyCode,
      status: payments.status,
      provider: payments.provider,
      providerReference: payments.providerReference,
      paidAt: payments.paidAt,
      createdAt: payments.createdAt,
      customerName: users.name,
    })
    .from(payments)
    .innerJoin(orders, eq(orders.id, payments.orderId))
    .innerJoin(users, eq(users.id, orders.customerUserId))
    .orderBy(desc(payments.createdAt))
    .limit(20);

  const refundTotals = new Map(
    refundedByCurrency.map((row) => [
      row.currencyCode,
      Number(row.totalMinor ?? 0),
    ]),
  );
  const confirmedTotals = new Map(
    confirmedByCurrency.map((row) => [
      row.currencyCode,
      Number(row.totalMinor ?? 0),
    ]),
  );
  const currencies = new Set([
    ...confirmedTotals.keys(),
    ...refundTotals.keys(),
  ]);
  const financialSummary = Array.from(currencies).map((currencyCode) => {
    const confirmedMinor = confirmedTotals.get(currencyCode) ?? 0;
    const refundedMinor = refundTotals.get(currencyCode) ?? 0;
    return {
      currencyCode,
      confirmedMinor,
      refundedMinor,
      netMinor: confirmedMinor - refundedMinor,
    };
  });

  return (
    <div dir="rtl">
      <p className="text-xs font-bold tracking-[0.18em] text-brand-gold-strong">
        إدارة الموقع
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em]">
        الإدارة المالية
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        ملخص الدفعات المؤكدة وقيود الاسترداد المسجلة، مع أحدث سجلات الدفع.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {financialSummary.length === 0 ? (
          <article className="rounded-2xl border border-border bg-white p-5">
            <p className="text-sm text-muted-foreground">
              لا توجد دفعات مؤكدة أو مبالغ مستردة حتى الآن.
            </p>
          </article>
        ) : (
          financialSummary.map((summary) => (
            <article
              key={summary.currencyCode}
              className="rounded-2xl border border-border bg-white p-5"
            >
              <p className="text-sm font-bold text-muted-foreground">
                ملخص {summary.currencyCode}
              </p>
              <p className="mt-3 text-sm">
                إجمالي الدفعات المؤكدة:{" "}
                {formatMinorAmount(
                  summary.confirmedMinor,
                  summary.currencyCode,
                )}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                إجمالي قيود الاسترداد المسجلة:{" "}
                {formatMinorAmount(summary.refundedMinor, summary.currencyCode)}
              </p>
              <p className="mt-2 text-sm font-bold">
                الصافي بعد احتساب القيود المسجلة:{" "}
                {formatMinorAmount(summary.netMinor, summary.currencyCode)}
              </p>
            </article>
          ))
        )}
      </div>

      <section className="mt-8 rounded-3xl border border-border bg-white p-6">
        <h2 className="text-xl font-bold">أحدث الدفعات</h2>
        {recentPayments.length === 0 ? (
          <p className="mt-5 text-sm text-muted-foreground">
            لا توجد سجلات دفع حتى الآن.
          </p>
        ) : (
          <div className="mt-5 divide-y divide-border">
            {recentPayments.map((payment) => (
              <div
                key={payment.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-bold">
                    {formatMinorAmount(
                      payment.amountMinor,
                      payment.currencyCode,
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    العميل: {payment.customerName} ·{" "}
                    {payment.providerReference ??
                      payment.provider ??
                      "لا يوجد مرجع دفع"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {payment.paidAt
                      ? `تاريخ الدفع: ${formatAdminDate(payment.paidAt)}`
                      : `تاريخ التسجيل: ${formatAdminDate(payment.createdAt)}`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-surface-subtle px-3 py-1 text-xs font-bold">
                    {formatAdminStatus(payment.status)}
                  </span>
                  <a
                    href={`/admin/orders/${payment.orderId}`}
                    className="text-sm font-bold text-brand-gold-strong underline"
                  >
                    عرض الطلب
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
