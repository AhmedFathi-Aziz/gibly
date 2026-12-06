import Link from "next/link";
import { and, desc, eq, ne } from "drizzle-orm";
import { getServerSession } from "@/lib/auth/get-session";
import { connection } from "next/server";
import { productRequests, quotations } from "@/lib/db/schema";
import { formatMinorAmount } from "@/lib/money";
import { formatStatus } from "@/lib/status";

export default async function QuotationsPage() {
  await connection();
  const { db, session } = await getServerSession();
  if (!session) return null;

  const rows = await db
    .select({
      quotation: quotations,
      request: productRequests,
    })
    .from(quotations)
    .innerJoin(productRequests, eq(quotations.requestId, productRequests.id))
    .where(
      and(
        eq(productRequests.customerUserId, session.user.id),
        ne(quotations.status, "draft"),
      ),
    )
    .orderBy(desc(quotations.createdAt));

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
          Quotations
        </h1>
        {rows.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-border bg-white p-8 text-center">
            <p className="text-sm text-muted-foreground">
              No quotations are available yet. Submit a product request to
              begin.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4">
            {rows.map(({ quotation, request }) => (
              <Link
                key={quotation.id}
                href={`/dashboard/quotations/${quotation.id}`}
                className="rounded-2xl border border-border bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold">
                      Request {request.id.slice(0, 8)} · Revision{" "}
                      {quotation.revisionNumber}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatMinorAmount(
                        quotation.totalMinor,
                        quotation.currencyCode,
                      )}
                    </p>
                  </div>
                  <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
                    {formatStatus(quotation.status)}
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
