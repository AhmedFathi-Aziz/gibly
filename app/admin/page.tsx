import {
  and,
  count,
  desc,
  eq,
  inArray,
  isNull,
  ne,
  notInArray,
} from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import {
  customerProfiles,
  orders,
  payments,
  productRequests,
  quotations,
  requestedProducts,
  users,
} from "@/lib/db/schema";
import {
  formatAdminCountry,
  formatAdminDate,
  formatAdminNumber,
  formatAdminStatus,
} from "@/lib/admin/format";
import Link from "next/link";

export const instant = false;

export default async function AdminOverviewPage() {
  await connection();
  const { db } = await getAuthorizedAdminContext([
    "requests.read",
    "reporting.read",
  ]);

  const [customerCount] = await db
    .select({ value: count() })
    .from(customerProfiles);
  const [requestCount] = await db
    .select({ value: count() })
    .from(productRequests);
  const [pendingRequestCount] = await db
    .select({ value: count() })
    .from(productRequests)
    .where(eq(productRequests.status, "request_submitted"));
  const [activeOrderCount] = await db
    .select({ value: count() })
    .from(orders)
    .where(notInArray(orders.status, ["delivered", "cancelled"]));
  const [pendingQuotationCount] = await db
    .select({ value: count() })
    .from(quotations)
    .where(eq(quotations.status, "sent"));
  const [unassignedRequestCount] = await db
    .select({ value: count() })
    .from(productRequests)
    .where(
      and(
        isNull(productRequests.assignedEmployeeUserId),
        ne(productRequests.status, "cancelled"),
      ),
    );
  const [pendingPaymentCount] = await db
    .select({ value: count() })
    .from(payments)
    .where(eq(payments.status, "pending"));
  const recentRequests = await db
    .select({
      id: productRequests.id,
      originCountryCode: productRequests.originCountryCode,
      destinationCountryCode: productRequests.destinationCountryCode,
      status: productRequests.status,
      createdAt: productRequests.createdAt,
      customerName: users.name,
      customerEmail: users.email,
    })
    .from(productRequests)
    .innerJoin(users, eq(users.id, productRequests.customerUserId))
    .orderBy(desc(productRequests.createdAt))
    .limit(8);
  const recentRequestIds = recentRequests.map((request) => request.id);
  const recentProducts = recentRequestIds.length
    ? await db
        .select({
          requestId: requestedProducts.requestId,
          name: requestedProducts.name,
        })
        .from(requestedProducts)
        .where(inArray(requestedProducts.requestId, recentRequestIds))
    : [];
  const productNamesByRequest = new Map<string, string[]>();
  for (const product of recentProducts) {
    const names = productNamesByRequest.get(product.requestId) ?? [];
    names.push(product.name);
    productNamesByRequest.set(product.requestId, names);
  }
  const stats = [
    {
      label: "العملاء",
      value: customerCount.value,
      href: "/admin/customers",
      detail: "إدارة حسابات العملاء",
    },
    {
      label: "إجمالي الطلبات",
      value: requestCount.value,
      href: "/admin/requests",
      detail: "كل طلبات المنتجات",
    },
    {
      label: "طلبات جديدة",
      value: pendingRequestCount.value,
      href: "/admin/requests",
      detail: "بانتظار بدء المراجعة",
    },
    {
      label: "طلبات غير مسندة",
      value: unassignedRequestCount.value,
      href: "/admin/requests",
      detail: "تحتاج إلى موظف مسؤول",
    },
    {
      label: "عروض بانتظار العميل",
      value: pendingQuotationCount.value,
      href: "/admin/quotations",
      detail: "تم إرسالها ولم يُرد عليها",
    },
    {
      label: "طلبات شراء نشطة",
      value: activeOrderCount.value,
      href: "/admin/orders",
      detail: "لم يتم تسليمها بعد",
    },
    {
      label: "مدفوعات معلّقة",
      value: pendingPaymentCount.value,
      href: "/admin/finance",
      detail: "تحتاج إلى متابعة",
    },
  ];

  return (
    <div>
      <p className="text-sm font-bold text-brand-gold-strong">مركز إدارة جيبلي</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-[-0.035em]">
        نظرة عامة
      </h1>
      <p className="mt-2 max-w-3xl text-sm leading-7 text-muted-foreground">
        تابع حركة الطلبات وعروض الأسعار والشراء والمدفوعات من مكان واحد. اختر أي
        بطاقة للانتقال مباشرة إلى تفاصيل القسم.
      </p>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-2xl border border-border bg-white p-5 transition-shadow hover:shadow-md"
          >
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-3 text-3xl font-bold">
              {formatAdminNumber(stat.value)}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">{stat.detail}</p>
          </Link>
        ))}
      </div>

      <section className="mt-8 rounded-3xl border border-border bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">أحدث طلبات المنتجات</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              الطلبات التي وصلت إلى النظام مؤخرًا
            </p>
          </div>
          <Link
            href="/admin/requests"
            className="rounded-full border border-border px-4 py-2 text-sm font-bold"
          >
            عرض كل الطلبات
          </Link>
        </div>
        {recentRequests.length === 0 ? (
          <div className="mt-5 rounded-2xl bg-surface-subtle p-6 text-center">
            <p className="font-bold">لا توجد طلبات حتى الآن</p>
            <p className="mt-2 text-sm text-muted-foreground">
              ستظهر طلبات العملاء هنا بمجرد إرسالها.
            </p>
          </div>
        ) : (
          <div className="mt-5 divide-y divide-border">
            {recentRequests.map((request) => (
              <Link
                key={request.id}
                href={`/admin/requests/${request.id}`}
                className="flex flex-col gap-3 py-4 transition-colors hover:bg-surface-warm sm:flex-row sm:items-center sm:justify-between sm:px-2"
              >
                <div className="min-w-0">
                  <p className="font-bold">{request.customerName}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {request.customerEmail} · {request.id.slice(0, 8)}
                  </p>
                  <p className="mt-2 text-sm">
                    {formatAdminCountry(request.originCountryCode)} →{" "}
                    {formatAdminCountry(request.destinationCountryCode)}
                  </p>
                  <p className="mt-1 truncate text-sm text-muted-foreground">
                    {(productNamesByRequest.get(request.id) ?? []).join("، ") ||
                      "لا توجد تفاصيل منتجات"}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                  <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
                    {formatAdminStatus(request.status)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatAdminDate(request.createdAt)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
