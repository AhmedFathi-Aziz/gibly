import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getServerSession } from "@/lib/auth/get-session";
import { connection } from "next/server";
import { productRequests } from "@/lib/db/schema";
import { formatStatus } from "@/lib/status";

export default async function RequestHistoryPage() {
  await connection();
  const { db, session } = await getServerSession();
  if (!session) return null;

  const requests = await db
    .select()
    .from(productRequests)
    .where(eq(productRequests.customerUserId, session.user.id))
    .orderBy(desc(productRequests.createdAt));

  return (
    <main className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard"
          className="text-sm font-bold text-brand-gold-strong"
        >
          ← لوحة العميل
        </Link>
        <div className="mt-5 flex items-end justify-between">
          <h1 className="text-4xl font-semibold tracking-[-0.035em]">
            طلبات المنتجات
          </h1>
          <Link
            href="/requests/new"
            className="h-10 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-white"
          >
            طلب جديد
          </Link>
        </div>
        {requests.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-border bg-white p-8 text-center">
            <p className="text-sm text-muted-foreground">
              لا توجد طلبات منتجات بعد.
            </p>
            <Link
              href="/requests/new"
              className="mt-4 inline-flex h-10 items-center rounded-full bg-brand-gold px-5 text-sm font-bold text-white"
            >
              إرسال طلب
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-4">
            {requests.map((request) => (
              <Link
                key={request.id}
                href={`/dashboard/requests/${request.id}`}
                className="rounded-2xl border border-border bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold">
                      {request.originCountryCode} →{" "}
                      {request.destinationCountryCode}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Request {request.id.slice(0, 8)}
                    </p>
                  </div>
                  <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
                    {formatStatus(request.status)}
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
