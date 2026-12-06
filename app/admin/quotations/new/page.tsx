import { desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { connection } from "next/server";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { QuotationItemsEditor } from "@/components/admin/quotation-items-editor";
import {
  formatAdminCountry,
  formatAdminDate,
  formatAdminStatus,
} from "@/lib/admin/format";
import {
  productImages,
  productRequests,
  requestedProducts,
  users,
} from "@/lib/db/schema";
import { createQuotation } from "./actions";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";

export default async function NewQuotationPage({
  searchParams,
}: {
  searchParams: Promise<{ requestId?: string }>;
}) {
  await connection();
  const { requestId } = await searchParams;
  const { db } = await getAuthorizedAdminContext(["quotations.manage"]);

  if (!requestId) {
    const requests = await db
      .select({
        id: productRequests.id,
        status: productRequests.status,
        createdAt: productRequests.createdAt,
        originCountryCode: productRequests.originCountryCode,
        destinationCountryCode: productRequests.destinationCountryCode,
        customerName: users.name,
        customerEmail: users.email,
      })
      .from(productRequests)
      .innerJoin(users, eq(users.id, productRequests.customerUserId))
      .where(
        inArray(productRequests.status, [
          "request_submitted",
          "under_review",
          "quotation_rejected",
        ]),
      )
      .orderBy(desc(productRequests.createdAt))
      .limit(50);

    return (
      <div>
        <p className="text-sm font-bold text-brand-gold-strong">
          إدارة التسعير
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-0.035em]">
          إنشاء عرض سعر
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          اختر طلب العميل الذي تريد إعداد عرض السعر له.
        </p>
        {requests.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-border bg-white p-8 text-center">
            <p className="font-bold">لا توجد طلبات متاحة للتسعير</p>
            <Link
              href="/admin/requests"
              className="mt-4 inline-flex rounded-full border border-border px-4 py-2 text-sm font-bold"
            >
              مراجعة الطلبات
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-3">
            {requests.map((request) => (
              <Link
                key={request.id}
                href={`/admin/quotations/new?requestId=${request.id}`}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-5 transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-bold">{request.customerName}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {request.customerEmail} · طلب {request.id.slice(0, 8)}
                  </p>
                  <p className="mt-2 text-sm">
                    {formatAdminCountry(request.originCountryCode)} →{" "}
                    {formatAdminCountry(request.destinationCountryCode)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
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

  const [request] = await db
    .select()
    .from(productRequests)
    .where(eq(productRequests.id, requestId))
    .limit(1);

  if (!request) {
    return (
      <div className="rounded-3xl border border-border bg-white p-8">
        <h1 className="text-2xl font-bold">الطلب غير موجود</h1>
        <Link
          href="/admin/quotations/new"
          className="mt-4 inline-flex rounded-full border border-border px-4 py-2 text-sm font-bold"
        >
          اختيار طلب آخر
        </Link>
      </div>
    );
  }

  if (
    !["request_submitted", "under_review", "quotation_rejected"].includes(
      request.status,
    )
  ) {
    return (
      <div className="rounded-3xl border border-border bg-white p-8">
        <h1 className="text-2xl font-bold">الطلب غير متاح لإنشاء عرض جديد</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          قد يكون للطلب عرض قائم أو طلب شراء تم إنشاؤه بالفعل.
        </p>
        <Link
          href="/admin/quotations/new"
          className="mt-4 inline-flex rounded-full border border-border px-4 py-2 text-sm font-bold"
        >
          اختيار طلب آخر
        </Link>
      </div>
    );
  }

  const requestedItems = await db
    .select()
    .from(requestedProducts)
    .where(eq(requestedProducts.requestId, request.id));
  const requestedImages = await db
    .select({
      id: productImages.id,
      requestedProductId: productImages.requestedProductId,
      originalName: productImages.originalName,
    })
    .from(productImages)
    .where(eq(productImages.requestId, request.id));
  const [customer] = await db
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, request.customerUserId))
    .limit(1);

  return (
    <div>
      <Link
        href="/admin/quotations/new"
        className="text-sm font-bold text-brand-gold-strong"
      >
        ← اختيار طلب آخر
      </Link>
      <h1 className="mt-4 text-4xl font-semibold tracking-[-0.035em]">
        إعداد عرض السعر
      </h1>
      <section className="mt-6 rounded-2xl border border-border bg-white p-5">
        <p className="font-bold">
          العميل: {customer?.name ?? "—"} · {customer?.email ?? "—"}
        </p>
        <p className="font-bold">
          طلب {request.id.slice(0, 8)} ·{" "}
          {formatAdminCountry(request.originCountryCode)} →{" "}
          {formatAdminCountry(request.destinationCountryCode)}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          أدخل الأسعار والرسوم بدقة؛ سيظهر الإجمالي للعميل قبل تأكيده.
        </p>
      </section>
      <section className="mt-4 rounded-2xl border border-border bg-white p-5">
        <h2 className="font-bold">المنتجات المطلوبة</h2>
        <div className="mt-3 space-y-3">
          {requestedItems.map((item) => (
            <article key={item.id} className="rounded-xl bg-surface-subtle p-4">
              <p className="font-bold">
                {item.name} · الكمية {item.quantity}
              </p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {item.description}
              </p>
              {item.productUrl ? (
                <a
                  href={item.productUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex text-sm font-bold text-brand-gold-strong underline"
                >
                  فتح رابط المنتج
                </a>
              ) : null}
              {item.preferredSize || item.preferredColor ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  {item.preferredSize ? `المقاس: ${item.preferredSize}` : ""}
                  {item.preferredSize && item.preferredColor ? " · " : ""}
                  {item.preferredColor ? `اللون: ${item.preferredColor}` : ""}
                </p>
              ) : null}
              {requestedImages
                .filter((image) => image.requestedProductId === item.id)
                .map((image) => (
                  <a
                    key={image.id}
                    href={`/api/product-images/${image.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex text-sm font-bold text-brand-gold-strong underline"
                  >
                    عرض الصورة: {image.originalName}
                  </a>
                ))}
            </article>
          ))}
        </div>
      </section>

      <form
        action={createQuotation}
        className="mt-6 max-w-4xl rounded-3xl border border-border bg-white p-5 sm:p-7"
      >
        <input type="hidden" name="requestId" value={request.id} />
        <h2 className="text-xl font-bold">العملة والرسوم</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            عملة عرض السعر
            <input
              name="currencyCode"
              defaultValue="EGP"
              pattern="[A-Z]{3}"
              maxLength={3}
              required
              className="mt-2 h-11 w-full rounded-xl border border-border px-3 uppercase"
            />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">
              أدخل رمز العملة، مثل EGP أو AED.
            </span>
          </label>
          {[
            ["serviceFeeMinor", "رسوم الخدمة"],
            ["shippingCostMinor", "تكلفة الشحن"],
            ["customsMinor", "الجمارك"],
            ["taxesMinor", "الضرائب"],
            ["otherChargesMinor", "رسوم أخرى"],
          ].map(([name, label]) => (
            <label key={name} className="text-sm font-semibold">
              {label} (بالقرش/الفلس)
              <input
                name={name}
                type="number"
                min={0}
                defaultValue={0}
                required
                className="mt-2 h-11 w-full rounded-xl border border-border px-3"
              />
            </label>
          ))}
        </div>

        <QuotationItemsEditor
          defaultCurrencyCode="EGP"
          requestedProducts={requestedItems.map((item) => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
          }))}
          initialItems={requestedItems.map((item) => ({
            requestedProductId: item.id,
            description: item.name,
            quantity: item.quantity,
            unitPriceMinor: 0,
            currencyCode: "EGP",
          }))}
        />

        <label className="mt-6 block text-sm font-semibold">
          الشروط والملاحظات
          <textarea
            name="termsText"
            rows={4}
            className="mt-2 w-full rounded-xl border border-border px-3 py-3"
          />
        </label>
        <label className="mt-5 block text-sm font-semibold">
          تاريخ انتهاء العرض
          <input
            name="expiresAt"
            type="datetime-local"
            className="mt-2 h-11 w-full rounded-xl border border-border px-3"
          />
        </label>
        <PendingSubmitButton className="mt-6 h-11 rounded-full bg-brand-gold px-6 text-sm font-bold text-foreground">
          حفظ مسودة عرض السعر
        </PendingSubmitButton>
      </form>
    </div>
  );
}
