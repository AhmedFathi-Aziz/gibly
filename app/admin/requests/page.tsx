import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import { productRequests, users } from "@/lib/db/schema";
import {
  formatAdminCountry,
  formatAdminDate,
  formatAdminStatus,
} from "@/lib/admin/format";

export const instant = false;

export default async function AdminRequestsPage() {
  await connection();
  const { db } = await getAuthorizedAdminContext([
    "requests.read",
    "requests.manage",
  ]);
  const requests = await db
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
    .orderBy(desc(productRequests.createdAt));

  return (
    <div>
      <p className="text-sm font-bold text-brand-gold-strong">إدارة العملاء والطلبات</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-[-0.035em]">
        طلبات المنتجات
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        راجع تفاصيل طلبات العملاء، وجهة الشحن، والحالة الحالية لكل طلب.
      </p>
      {requests.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-border bg-white p-8 text-center">
          <p className="font-bold">لا توجد طلبات منتجات حتى الآن</p>
          <p className="mt-2 text-sm text-muted-foreground">
            ستظهر الطلبات الجديدة هنا عند إرسالها من العملاء.
          </p>
        </div>
      ) : (
        <div className="mt-8 divide-y divide-border overflow-hidden rounded-3xl border border-border bg-white">
          {requests.map((request) => (
            <Link
              key={request.id}
              href={`/admin/requests/${request.id}`}
              className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-surface-warm sm:flex-row sm:items-center sm:justify-between"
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
    </div>
  );
}
