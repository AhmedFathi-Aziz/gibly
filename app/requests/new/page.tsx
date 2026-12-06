import { eq } from "drizzle-orm";
import Link from "next/link";
import { getServerSession } from "@/lib/auth/get-session";
import { productCategories } from "@/lib/db/schema";
import { connection } from "next/server";
import { RequestForm } from "./request-form";
import { cookies } from "next/headers";

export const instant = false;

type NewRequestPageProps = {
  searchParams: Promise<{ productUrl?: string | string[] }>;
};

export default async function NewRequestPage({
  searchParams,
}: NewRequestPageProps) {
  await connection();
  const params = await searchParams;
  const productUrl =
    typeof params.productUrl === "string" && params.productUrl.length <= 2048
      ? params.productUrl
      : "";
  const { db, session } = await getServerSession();
  if (!session) return null;
  const cookieStore = await cookies();
  const locale = cookieStore.get("gibly_locale")?.value === "en" ? "en" : "ar";

  const categories = await db
    .select({
      id: productCategories.id,
      nameEn: productCategories.nameEn,
      nameAr: productCategories.nameAr,
    })
    .from(productCategories)
    .where(eq(productCategories.isActive, true));

  return (
    <main className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-5xl">
        <Link href="/dashboard" className="text-sm font-bold text-brand-gold-strong">
          ← لوحة العميل
        </Link>
        <h1 className="mt-5 text-4xl font-semibold tracking-[-0.035em]">
          اطلب منتجًا
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">
          أضف منتجًا واحدًا أو عدة منتجات. سيراجع فريق جيبلي التفاصيل ويجهز عرض
          سعر واضح قبل إجراء أي شراء.
        </p>
        <div className="mt-8">
          <RequestForm
            categories={categories}
            locale={locale}
            initialProductUrl={productUrl}
          />
        </div>
      </div>
    </main>
  );
}
