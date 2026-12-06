import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getServerSession } from "@/lib/auth/get-session";
import { connection } from "next/server";
import { productRequests } from "@/lib/db/schema";
import { formatStatus } from "@/lib/status";
import { GiblyLogo } from "@/components/gibly-logo";

export const instant = false;

export default async function DashboardPage() {
  await connection();
  const { db, session } = await getServerSession();
  if (!session) return null;

  const recentRequests = await db
    .select()
    .from(productRequests)
    .where(eq(productRequests.customerUserId, session.user.id))
    .orderBy(desc(productRequests.createdAt))
    .limit(5);

  return (
    <main className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <GiblyLogo size={44} name="Gibly" />
            <p className="mt-5 text-sm font-bold text-brand-gold-strong">
              حساب جيبلي
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-0.035em]">
              لوحة العميل
            </h1>
          </div>
          <Link
            href="/requests/new"
            className="inline-flex h-11 items-center justify-center rounded-full bg-brand-gold px-5 text-sm font-bold text-foreground"
          >
            اطلب منتجًا
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            ["الطلبات", "/dashboard/requests"],
            ["عروض الأسعار", "/dashboard/quotations"],
            ["الطلبات الشرائية", "/dashboard/orders"],
          ].map(([title, href]) => (
            <Link
              key={title}
              href={href}
              className="rounded-2xl border border-border bg-white p-5"
            >
              <h2 className="font-bold">{title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                عرض وإدارة {title}
              </p>
            </Link>
          ))}
        </div>

        <section className="mt-8 rounded-3xl border border-border bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">أحدث الطلبات</h2>
            <Link
              href="/dashboard/requests"
              className="text-sm font-bold text-brand-gold-strong"
            >
              عرض الكل
            </Link>
          </div>
          {recentRequests.length === 0 ? (
            <p className="mt-5 text-sm text-muted-foreground">
              لم ترسل أي طلب منتج بعد.
            </p>
          ) : (
            <div className="mt-5 divide-y divide-border">
              {recentRequests.map((request) => (
                <Link
                  key={request.id}
                  href={`/dashboard/requests/${request.id}`}
                  className="flex items-center justify-between py-4"
                >
                  <div>
                    <p className="font-bold">
                      {request.originCountryCode} →{" "}
                      {request.destinationCountryCode}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {request.id.slice(0, 8)}
                    </p>
                  </div>
                  <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
                    {formatStatus(request.status)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
