import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import { productRequests, quotations, users } from "@/lib/db/schema";
import { formatMinorAmount } from "@/lib/money";
import {
  formatAdminCountry,
  formatAdminDate,
  formatAdminStatus,
} from "@/lib/admin/format";

export const instant = false;

export default async function AdminQuotationsPage() {
  await connection();
  const { db } = await getAuthorizedAdminContext(["quotations.manage"]);
  const rows = await db
    .select({
      quotation: quotations,
      requestId: productRequests.id,
      originCountryCode: productRequests.originCountryCode,
      destinationCountryCode: productRequests.destinationCountryCode,
      customerName: users.name,
      customerEmail: users.email,
    })
    .from(quotations)
    .innerJoin(productRequests, eq(quotations.requestId, productRequests.id))
    .innerJoin(users, eq(users.id, productRequests.customerUserId))
    .orderBy(desc(quotations.createdAt));

  const requests = await db
    .select()
    .from(productRequests)
    .orderBy(desc(productRequests.createdAt));

  return (
    <div>
      <p className="text-sm font-bold text-brand-gold-strong">إدارة التسعير</p>
      <div className="mt-2 flex items-center justify-between">
        <h1 className="text-4xl font-semibold tracking-[-0.035em]">
          عروض الأسعار
        </h1>
        {requests.length ? (
          <Link
            href={`/admin/quotations/new?requestId=${requests[0].id}`}
            className="inline-flex h-10 items-center rounded-full bg-primary px-4 text-sm font-bold text-white"
          >
            إنشاء عرض سعر
          </Link>
        ) : null}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        أنشئ عروض الأسعار، راجع قيمها، وتابع ردود العملاء.
      </p>
      {rows.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-border bg-white p-8 text-center">
          <p className="font-bold">لا توجد عروض أسعار حتى الآن</p>
          <p className="mt-2 text-sm text-muted-foreground">
            ابدأ بإنشاء عرض سعر من طلب منتج جديد.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4">
          {rows.map(
            ({
              quotation,
              requestId,
              originCountryCode,
              destinationCountryCode,
              customerName,
              customerEmail,
            }) => (
              <Link
                key={quotation.id}
                href={`/admin/quotations/${quotation.id}`}
                className="rounded-2xl border border-border bg-white p-5 transition-shadow hover:shadow-md"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-bold">{customerName}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {customerEmail} · طلب {requestId.slice(0, 8)}
                    </p>
                    <p className="mt-2 text-sm">
                      {formatAdminCountry(originCountryCode)} →{" "}
                      {formatAdminCountry(destinationCountryCode)}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatMinorAmount(
                        quotation.totalMinor,
                        quotation.currencyCode,
                      )}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatAdminDate(quotation.createdAt)}
                    </p>
                  </div>
                  <span className="w-fit rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
                    {formatAdminStatus(quotation.status)}
                  </span>
                </div>
              </Link>
            ),
          )}
        </div>
      )}
    </div>
  );
}
