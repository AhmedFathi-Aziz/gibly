import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { getServerSession } from "@/lib/auth/get-session";
import { connection } from "next/server";
import {
  productRequests,
  quotationItems,
  quotationMessages,
  quotations,
} from "@/lib/db/schema";
import { formatMinorAmount } from "@/lib/money";
import { formatStatus } from "@/lib/status";
import { acceptQuotation, clarifyQuotation, rejectQuotation } from "./actions";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";

export default async function QuotationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const { db, session } = await getServerSession();
  if (!session) return null;

  const [row] = await db
    .select({ quotation: quotations, request: productRequests })
    .from(quotations)
    .innerJoin(productRequests, eq(quotations.requestId, productRequests.id))
    .where(
      and(
        eq(quotations.id, id),
        eq(productRequests.customerUserId, session.user.id),
      ),
    )
    .limit(1);

  if (!row || row.quotation.status === "draft") {
    return (
      <main className="grid min-h-screen place-items-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Quotation not found</h1>
          <Link
            href="/dashboard/quotations"
            className="mt-4 inline-block font-bold text-brand-gold-strong"
          >
            Back to quotations
          </Link>
        </div>
      </main>
    );
  }

  const [items, messages] = await Promise.all([
    db
      .select()
      .from(quotationItems)
      .where(eq(quotationItems.quotationId, row.quotation.id)),
    db
      .select()
      .from(quotationMessages)
      .where(
        and(
          eq(quotationMessages.quotationId, row.quotation.id),
          eq(quotationMessages.customerVisible, true),
        ),
      )
      .orderBy(asc(quotationMessages.createdAt)),
  ]);

  const quote = row.quotation;
  // This route is request-time rendered after connection(), so expiry is evaluated per visit.
  const isExpired = Boolean(
    // eslint-disable-next-line react-hooks/purity
    quote.expiresAt && quote.expiresAt.getTime() <= Date.now(),
  );
  const canRespond = quote.status === "sent" && !isExpired;

  return (
    <main className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard/quotations"
          className="text-sm font-bold text-brand-gold-strong"
        >
          ← Quotations
        </Link>
        <div className="mt-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
              Revision {quote.revisionNumber}
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-0.035em]">
              Quotation
            </h1>
          </div>
          <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
            {formatStatus(isExpired ? "expired" : quote.status)}
          </span>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
          <section className="rounded-3xl border border-border bg-white p-6">
            <h2 className="text-xl font-bold">Items</h2>
            {items.length === 0 ? (
              <p className="mt-5 text-sm text-muted-foreground">
                No items have been prepared for this quotation.
              </p>
            ) : (
              <div className="mt-5 divide-y divide-border">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between gap-4 py-4"
                  >
                    <div>
                      <p className="font-bold">{item.description}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Quantity {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-bold">
                      {formatMinorAmount(
                        item.lineTotalMinor,
                        item.currencyCode,
                      )}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 space-y-2 border-t border-border pt-5 text-sm">
              {[
                ["Subtotal", quote.subtotalMinor],
                ["Service fee", quote.serviceFeeMinor],
                ["Shipping", quote.shippingCostMinor],
                ["Customs", quote.customsMinor],
                ["Taxes", quote.taxesMinor],
                ["Other charges", quote.otherChargesMinor],
              ].map(([label, amount]) => (
                <div key={String(label)} className="flex justify-between">
                  <span className="text-muted-foreground">{label}</span>
                  <span>
                    {formatMinorAmount(Number(amount), quote.currencyCode)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-border pt-4 text-lg font-bold">
                <span>Total</span>
                <span>
                  {formatMinorAmount(quote.totalMinor, quote.currencyCode)}
                </span>
              </div>
            </div>
            {quote.termsText ? (
              <div className="mt-6 border-t border-border pt-5">
                <h3 className="font-bold">Terms and notes</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                  {quote.termsText}
                </p>
              </div>
            ) : null}
            {quote.expiresAt ? (
              <p className="mt-4 text-sm text-muted-foreground">
                Expires: {new Date(quote.expiresAt).toLocaleString()}
              </p>
            ) : null}
          </section>

          <aside className="space-y-4">
            {canRespond ? (
              <section className="rounded-3xl border border-border bg-white p-5">
                <h2 className="text-lg font-bold">Your response</h2>
                <form action={acceptQuotation} className="mt-4">
                  <input type="hidden" name="quotationId" value={quote.id} />
                  <PendingSubmitButton
                    pendingLabel="Accepting quotation..."
                    className="h-11 w-full rounded-full bg-brand-gold text-sm font-bold text-foreground"
                  >
                    Accept quotation
                  </PendingSubmitButton>
                </form>
                <form action={clarifyQuotation} className="mt-3">
                  <input type="hidden" name="quotationId" value={quote.id} />
                  <textarea
                    name="message"
                    required
                    minLength={3}
                    rows={3}
                    placeholder="Ask for clarification"
                    className="w-full rounded-xl border border-border px-3 py-3 text-sm"
                  />
                  <PendingSubmitButton
                    pendingLabel="Sending..."
                    className="mt-2 h-10 w-full rounded-full border border-border text-sm font-bold"
                  >
                    Request clarification
                  </PendingSubmitButton>
                </form>
                <form action={rejectQuotation} className="mt-3">
                  <input type="hidden" name="quotationId" value={quote.id} />
                  <PendingSubmitButton
                    pendingLabel="Rejecting quotation..."
                    className="h-10 w-full rounded-full text-sm font-bold text-red-700"
                  >
                    Reject quotation
                  </PendingSubmitButton>
                </form>
              </section>
            ) : quote.status === "clarification_requested" ? (
              <section className="rounded-3xl border border-border bg-white p-5">
                <h2 className="text-lg font-bold">
                  Waiting for the team&apos;s response
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  You can accept or reject the offer after the team responds to
                  your clarification.
                </p>
                <form action={rejectQuotation} className="mt-3">
                  <input type="hidden" name="quotationId" value={quote.id} />
                  <PendingSubmitButton
                    pendingLabel="Withdrawing..."
                    className="h-10 w-full rounded-full text-sm font-bold text-red-700"
                  >
                    Withdraw this quotation request
                  </PendingSubmitButton>
                </form>
              </section>
            ) : null}

            {isExpired ? (
              <section className="rounded-3xl border border-border bg-white p-5">
                <h2 className="text-lg font-bold">Quotation expired</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  This offer can no longer be accepted. Contact the team for a
                  revised offer.
                </p>
              </section>
            ) : null}

            <section className="rounded-3xl border border-border bg-white p-5">
              <h2 className="text-lg font-bold">Messages</h2>
              {messages.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  No clarification messages yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className="rounded-xl bg-surface-subtle p-3 text-sm"
                    >
                      {message.message}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
