import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { getServerSession } from "@/lib/auth/get-session";
import { cookies } from "next/headers";
import { connection } from "next/server";
import {
  productRequests,
  productImages,
  requestedProducts,
  requestStatusEvents,
} from "@/lib/db/schema";
import { normalizeLocale } from "@/lib/i18n";
import { formatStatus } from "@/lib/status";

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get("gibly_locale")?.value);
  const isArabic = locale === "ar";
  const countryNames: Record<string, string> = isArabic
    ? { EG: "مصر", AE: "الإمارات العربية المتحدة" }
    : {};
  const { db, session } = await getServerSession();
  if (!session) return null;

  const [request] = await db
    .select()
    .from(productRequests)
    .where(
      and(
        eq(productRequests.id, id),
        eq(productRequests.customerUserId, session.user.id),
      ),
    )
    .limit(1);

  if (!request) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold">
            {isArabic ? "لم يتم العثور على الطلب" : "Request not found"}
          </h1>
          <Link
            href="/dashboard/requests"
            className="mt-4 inline-block font-bold text-brand-gold-strong"
          >
            {isArabic ? "العودة إلى الطلبات" : "Back to requests"}
          </Link>
        </div>
      </main>
    );
  }

  const products = await db
    .select()
    .from(requestedProducts)
    .where(eq(requestedProducts.requestId, request.id));
  const images = await db
    .select({
      id: productImages.id,
      requestedProductId: productImages.requestedProductId,
      originalName: productImages.originalName,
    })
    .from(productImages)
    .where(eq(productImages.requestId, request.id));
  const timeline = await db
    .select()
    .from(requestStatusEvents)
    .where(eq(requestStatusEvents.requestId, request.id))
    .orderBy(desc(requestStatusEvents.createdAt));

  return (
    <main className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard/requests"
          className="text-sm font-bold text-brand-gold-strong"
        >
          {isArabic ? "← الطلبات" : "← Requests"}
        </Link>
        <div className="mt-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
              {isArabic ? "الطلب" : "Request"} {request.id.slice(0, 8)}
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-0.035em]">
              {isArabic
                ? `من ${countryNames[request.originCountryCode] ?? request.originCountryCode} إلى ${countryNames[request.destinationCountryCode] ?? request.destinationCountryCode}`
                : `${request.originCountryCode} → ${request.destinationCountryCode}`}
            </h1>
          </div>
          <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
            {formatStatus(request.status, locale)}
          </span>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
          <section className="space-y-4">
            {products.map((product) => (
              <article
                key={product.id}
                className="rounded-3xl border border-border bg-white p-6"
              >
                <h2 className="text-xl font-bold">{product.name}</h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  {product.description}
                </p>
                <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                  <p>
                    <span className="font-bold">
                      {isArabic ? "الكمية:" : "Quantity:"}
                    </span>{" "}
                    {product.quantity}
                  </p>
                  {product.preferredSize ? (
                    <p>
                      <span className="font-bold">
                        {isArabic ? "المقاس:" : "Size:"}
                      </span>{" "}
                      {product.preferredSize}
                    </p>
                  ) : null}
                  {product.preferredColor ? (
                    <p>
                      <span className="font-bold">
                        {isArabic ? "اللون:" : "Color:"}
                      </span>{" "}
                      {product.preferredColor}
                    </p>
                  ) : null}
                  {product.variations ? (
                    <p>
                      <span className="font-bold">
                        {isArabic ? "التفاصيل:" : "Variations:"}
                      </span>{" "}
                      {product.variations}
                    </p>
                  ) : null}
                  {images.some(
                    (image) => image.requestedProductId === product.id,
                  ) ? (
                    <div className="mt-3 flex flex-wrap gap-3">
                      {images
                        .filter(
                          (image) => image.requestedProductId === product.id,
                        )
                        .map((image) => (
                          <a
                            key={image.id}
                            href={`/api/product-images/${image.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm font-bold text-brand-gold-strong underline"
                          >
                            {isArabic ? "عرض الصورة" : "View image"}:{" "}
                            {image.originalName}
                          </a>
                        ))}
                    </div>
                  ) : null}
                </div>
              </article>
            ))}
          </section>

          <aside className="rounded-3xl border border-border bg-white p-6">
            <h2 className="text-lg font-bold">
              {isArabic ? "سجل حالة الطلب" : "Status timeline"}
            </h2>
            <div className="mt-5 space-y-4">
              {timeline.map((event) => (
                <div
                  key={event.id}
                  className="border-l-2 border-brand-gold pl-4"
                >
                  <p className="text-sm font-bold">
                    {formatStatus(event.newStatus, locale)}
                  </p>
                  {event.note ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {isArabic && event.note === "Submitted by customer"
                        ? "تم الإرسال بواسطة العميل"
                        : event.note}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
