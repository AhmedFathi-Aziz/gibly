import Link from "next/link";
import { eq } from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import {
  productRequests,
  quotationItems,
  quotationMessages,
  quotations,
  quotationRevisions,
  requestedProducts,
  users,
} from "@/lib/db/schema";
import { formatMinorAmount } from "@/lib/money";
import {
  formatAdminCountry,
  formatAdminDate,
  formatAdminRevisionReason,
  formatAdminStatus,
} from "@/lib/admin/format";
import { QuotationItemsEditor } from "@/components/admin/quotation-items-editor";
import { replyToQuotation, sendQuotation, updateQuotation } from "./actions";

export default async function AdminQuotationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const { db } = await getAuthorizedAdminContext(["quotations.manage"]);
  const [quotation] = await db
    .select()
    .from(quotations)
    .where(eq(quotations.id, id))
    .limit(1);
  if (!quotation) {
    return (
      <div>
        <h1 className="text-2xl font-bold">عرض السعر غير موجود</h1>
        <Link
          href="/admin/quotations"
          className="mt-3 inline-block text-brand-gold-strong"
        >
          العودة إلى عروض الأسعار
        </Link>
      </div>
    );
  }
  const items = await db
    .select()
    .from(quotationItems)
    .where(eq(quotationItems.quotationId, quotation.id));
  const revisions = await db
    .select()
    .from(quotationRevisions)
    .where(eq(quotationRevisions.quotationId, quotation.id));
  const messages = await db
    .select()
    .from(quotationMessages)
    .where(eq(quotationMessages.quotationId, quotation.id));
  const requestedItems = await db
    .select({
      id: requestedProducts.id,
      name: requestedProducts.name,
      quantity: requestedProducts.quantity,
    })
    .from(requestedProducts)
    .where(eq(requestedProducts.requestId, quotation.requestId));
  const [requestDetails] = await db
    .select({
      customerName: users.name,
      customerEmail: users.email,
      originCountryCode: productRequests.originCountryCode,
      destinationCountryCode: productRequests.destinationCountryCode,
    })
    .from(productRequests)
    .innerJoin(users, eq(users.id, productRequests.customerUserId))
    .where(eq(productRequests.id, quotation.requestId))
    .limit(1);
  const expiresValue = quotation.expiresAt
    ? new Date(quotation.expiresAt).toISOString().slice(0, 16)
    : "";

  return (
    <div>
      <Link
        href="/admin/quotations"
        className="text-sm font-bold text-brand-gold-strong"
      >
        ← عروض الأسعار
      </Link>
      <div className="mt-5 flex items-center justify-between">
        <h1 className="text-4xl font-semibold tracking-[-0.035em]">
          عرض السعر {quotation.id.slice(0, 8)}
        </h1>
        <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
          {formatAdminStatus(quotation.status)}
        </span>
      </div>

      <section className="mt-6 grid gap-3 rounded-2xl border border-border bg-white p-5 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">العميل</p>
          <p className="mt-1 font-bold">
            {requestDetails?.customerName ?? "—"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {requestDetails?.customerEmail ?? "—"}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">رقم الطلب</p>
          <p className="mt-1 font-bold">{quotation.requestId.slice(0, 8)}</p>
          {requestDetails ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {formatAdminCountry(requestDetails.originCountryCode)} →{" "}
              {formatAdminCountry(requestDetails.destinationCountryCode)}
            </p>
          ) : null}
          <p className="mt-1 text-xs text-muted-foreground">
            أُنشئ في {formatAdminDate(quotation.createdAt)}
          </p>
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
        <form
          action={updateQuotation}
          className="rounded-3xl border border-border bg-white p-6"
        >
          <input type="hidden" name="quotationId" value={quotation.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">
              عملة عرض السعر
              <input
                name="currencyCode"
                defaultValue={quotation.currencyCode}
                pattern="[A-Z]{3}"
                required
                className="mt-2 h-11 w-full rounded-xl border border-border px-3 uppercase"
              />
            </label>
            {[
              ["serviceFeeMinor", "رسوم الخدمة", quotation.serviceFeeMinor],
              ["shippingCostMinor", "تكلفة الشحن", quotation.shippingCostMinor],
              ["customsMinor", "الجمارك", quotation.customsMinor],
              ["taxesMinor", "الضرائب", quotation.taxesMinor],
              ["otherChargesMinor", "رسوم أخرى", quotation.otherChargesMinor],
            ].map(([name, label, value]) => (
              <label key={String(name)} className="text-sm font-semibold">
                {label} (بالقرش/الفلس)
                <input
                  name={String(name)}
                  type="number"
                  min={0}
                  defaultValue={Number(value)}
                  required
                  className="mt-2 h-11 w-full rounded-xl border border-border px-3"
                />
              </label>
            ))}
          </div>
          <QuotationItemsEditor
            defaultCurrencyCode={quotation.currencyCode}
            requestedProducts={requestedItems}
            initialItems={items.map((item) => ({
              description: item.description,
              quantity: item.quantity,
              unitPriceMinor: item.unitPriceMinor,
              currencyCode: item.currencyCode,
              requestedProductId: item.requestedProductId,
            }))}
          />
          <label className="mt-5 block text-sm font-semibold">
            الشروط والملاحظات
            <textarea
              name="termsText"
              rows={4}
              defaultValue={quotation.termsText ?? ""}
              className="mt-2 w-full rounded-xl border border-border px-3 py-3"
            />
          </label>
          <label className="mt-5 block text-sm font-semibold">
            تاريخ انتهاء العرض
            <input
              name="expiresAt"
              type="datetime-local"
              defaultValue={expiresValue}
              className="mt-2 h-11 w-full rounded-xl border border-border px-3"
            />
          </label>
          <div className="mt-6 rounded-xl bg-surface-subtle p-4">
            <p className="text-sm text-muted-foreground">إجمالي عرض السعر</p>
            <p className="mt-1 text-xl font-bold">
              {formatMinorAmount(quotation.totalMinor, quotation.currencyCode)}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-y-2 border-t border-border pt-3 text-sm">
              {[
                ["قيمة المنتجات", quotation.subtotalMinor],
                ["رسوم الخدمة", quotation.serviceFeeMinor],
                ["الشحن", quotation.shippingCostMinor],
                ["الجمارك", quotation.customsMinor],
                ["الضرائب", quotation.taxesMinor],
                ["رسوم أخرى", quotation.otherChargesMinor],
              ].map(([label, amount]) => (
                <div key={String(label)} className="contents">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-left font-semibold" dir="ltr">
                    {formatMinorAmount(Number(amount), quotation.currencyCode)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <button
            type="submit"
            className="mt-5 h-11 rounded-full bg-primary px-5 text-sm font-bold text-white"
          >
            حفظ التعديلات
          </button>
        </form>

        <aside className="space-y-4">
          {quotation.status === "draft" ? (
            <form
              action={sendQuotation}
              className="rounded-3xl border border-border bg-white p-5"
            >
              <input type="hidden" name="quotationId" value={quotation.id} />
              <h2 className="text-lg font-bold">إرسال إلى العميل</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                بعد الإرسال سيظهر عرض السعر الحالي للعميل للمراجعة.
              </p>
              <button
                type="submit"
                className="mt-4 h-10 w-full rounded-full bg-brand-gold text-sm font-bold"
              >
                إرسال عرض السعر
              </button>
            </form>
          ) : null}
          <section className="rounded-3xl border border-border bg-white p-5">
            <h2 className="text-lg font-bold">استفسارات العميل</h2>
            {messages.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                لا توجد استفسارات على هذا العرض.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {messages.map((message) => (
                  <article
                    key={message.id}
                    className="rounded-xl bg-surface-subtle p-3 text-sm"
                  >
                    <p className="leading-7">{message.message}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {formatAdminDate(message.createdAt)}
                    </p>
                  </article>
                ))}
              </div>
            )}
            {quotation.status === "clarification_requested" ? (
              <form
                action={replyToQuotation}
                className="mt-4 border-t border-border pt-4"
              >
                <input type="hidden" name="quotationId" value={quotation.id} />
                <label className="block text-sm font-semibold">
                  الرد على العميل
                  <textarea
                    name="message"
                    required
                    minLength={3}
                    maxLength={2000}
                    rows={3}
                    className="mt-2 w-full rounded-xl border border-border px-3 py-3"
                  />
                </label>
                <button
                  type="submit"
                  className="mt-3 h-10 w-full rounded-full border border-border text-sm font-bold"
                >
                  إرسال الرد
                </button>
              </form>
            ) : null}
          </section>
          <section className="rounded-3xl border border-border bg-white p-5">
            <h2 className="text-lg font-bold">سجل التعديلات</h2>
            {revisions.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                لا توجد تعديلات مسجلة.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {revisions.map((revision) => (
                  <div
                    key={revision.id}
                    className="border-l-2 border-brand-gold pl-3"
                  >
                    <p className="text-sm font-bold">
                      التعديل رقم {revision.revisionNumber}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatAdminDate(revision.createdAt)}
                    </p>
                    {revision.reason ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatAdminRevisionReason(revision.reason)}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
