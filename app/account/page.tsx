import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CustomerNavigation } from "@/components/customer-navigation";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";
import { createAuth } from "@/lib/auth";
import { createDatabase } from "@/lib/db/client";
import { addresses, customerProfiles, users } from "@/lib/db/schema";
import { addAddress, updateProfile } from "./actions";

export default async function AccountPage() {
  await connection();
  const { env } = await getCloudflareContext({ async: true });
  const auth = createAuth(env.DB as D1Database, {
    BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET as string | undefined,
    BETTER_AUTH_URL: env.BETTER_AUTH_URL as string | undefined,
    NEXTJS_ENV: env.NEXTJS_ENV as string | undefined,
  });
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/sign-in?callbackUrl=/account");
  }

  const db = createDatabase(env.DB as D1Database);
  const [profile] = await db
    .select({
      name: users.name,
      email: users.email,
      phone: customerProfiles.phone,
      preferredLocale: customerProfiles.preferredLocale,
    })
    .from(users)
    .leftJoin(customerProfiles, eq(customerProfiles.userId, users.id))
    .where(eq(users.id, session.user.id))
    .limit(1);
  const customerAddresses = await db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, session.user.id))
    .orderBy(addresses.isDefault);

  return (
    <>
      <CustomerNavigation activeHref="/account" />
      <main
        lang="ar"
        dir="rtl"
        className="min-h-screen bg-background px-4 py-8 sm:px-5 sm:py-10"
      >
        <div className="mx-auto max-w-6xl">
          <div className="mb-7">
            <p className="text-sm font-bold text-brand-gold-strong">
              حساب جيبلي
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              الملف الشخصي والعناوين
            </h1>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              حدّث بياناتك واحفظ عناوين التوصيل لاستخدامها في طلباتك القادمة.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <form
              action={updateProfile}
              className="rounded-3xl border border-border bg-white p-5 sm:p-6"
            >
              <h2 className="text-xl font-bold">بياناتك الشخصية</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                تأكد من صحة بيانات التواصل لتسهيل متابعة طلباتك.
              </p>
              <label
                className="mt-6 block text-sm font-semibold"
                htmlFor="name"
              >
                الاسم الكامل
              </label>
              <input
                id="name"
                name="name"
                defaultValue={profile?.name ?? session.user.name}
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
                className="mt-2 h-11 w-full rounded-xl border border-border px-3"
              />
              <label
                className="mt-5 block text-sm font-semibold"
                htmlFor="email"
              >
                البريد الإلكتروني
              </label>
              <input
                id="email"
                type="email"
                value={profile?.email ?? session.user.email}
                readOnly
                dir="ltr"
                className="mt-2 h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 text-left"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                لا يمكن تغيير البريد الإلكتروني من هذه الصفحة.
              </p>
              <label
                className="mt-5 block text-sm font-semibold"
                htmlFor="phone"
              >
                رقم الهاتف
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                defaultValue={profile?.phone ?? ""}
                maxLength={32}
                className="mt-2 h-11 w-full rounded-xl border border-border px-3"
              />
              <label
                className="mt-5 block text-sm font-semibold"
                htmlFor="preferredLocale"
              >
                اللغة المفضلة
              </label>
              <select
                id="preferredLocale"
                name="preferredLocale"
                defaultValue={profile?.preferredLocale ?? "ar"}
                className="mt-2 h-11 w-full rounded-xl border border-border bg-white px-3"
              >
                <option value="ar">العربية</option>
                <option value="en">English</option>
              </select>
              <PendingSubmitButton className="mt-6 h-11 w-full rounded-full bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary/90 sm:w-auto">
                حفظ التغييرات
              </PendingSubmitButton>
            </form>

            <form
              action={addAddress}
              className="rounded-3xl border border-border bg-white p-5 sm:p-6"
            >
              <h2 className="text-xl font-bold">إضافة عنوان للتوصيل</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                أضف عنوانًا واضحًا وبيانات مستلم يمكن التواصل معه.
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {[
                  ["label", "اسم مختصر للعنوان", "المنزل"],
                  ["fullName", "اسم المستلم", ""],
                  ["phone", "رقم هاتف المستلم", ""],
                  ["line1", "العنوان بالتفصيل", ""],
                  ["line2", "تفاصيل إضافية (اختياري)", ""],
                  ["city", "المدينة", ""],
                  ["stateProvince", "المحافظة أو الإمارة", ""],
                  ["postalCode", "الرمز البريدي (اختياري)", ""],
                ].map(([name, label, placeholder]) => (
                  <label
                    key={name}
                    className="text-sm font-semibold"
                    htmlFor={`address-${name}`}
                  >
                    {label}
                    <input
                      id={`address-${name}`}
                      name={name}
                      placeholder={placeholder}
                      autoComplete={
                        name === "fullName"
                          ? "name"
                          : name === "phone"
                            ? "tel"
                            : undefined
                      }
                      required={[
                        "label",
                        "fullName",
                        "phone",
                        "line1",
                        "city",
                      ].includes(name)}
                      className="mt-2 h-11 w-full rounded-xl border border-border px-3"
                    />
                  </label>
                ))}
              </div>
              <label
                className="mt-4 block text-sm font-semibold"
                htmlFor="countryCode"
              >
                الدولة
              </label>
              <select
                id="countryCode"
                name="countryCode"
                defaultValue="EG"
                required
                className="mt-2 h-11 w-full rounded-xl border border-border bg-white px-3"
              >
                <option value="EG">مصر</option>
                <option value="AE">الإمارات العربية المتحدة</option>
              </select>
              <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" name="isDefault" className="size-4" />
                اجعل هذا العنوان الافتراضي
              </label>
              <PendingSubmitButton className="mt-6 h-11 w-full rounded-full bg-brand-gold px-5 text-sm font-bold text-foreground transition-colors hover:bg-brand-gold/90 sm:w-auto">
                حفظ العنوان
              </PendingSubmitButton>
            </form>
          </div>

          <section className="mt-6 rounded-3xl border border-border bg-white p-5 sm:p-6">
            <h2 className="text-xl font-bold">عناوين التوصيل المحفوظة</h2>
            {customerAddresses.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                لم تحفظ أي عنوان بعد. أضف عنوانًا لتسهيل طلباتك القادمة.
              </p>
            ) : (
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {customerAddresses.map((address) => (
                  <article
                    key={address.id}
                    className="rounded-2xl border border-border p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-bold">{address.label}</h3>
                      {address.isDefault ? (
                        <span className="shrink-0 rounded-full bg-brand-gold-soft px-2 py-1 text-xs font-bold text-brand-gold-strong">
                          العنوان الافتراضي
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm leading-7 text-muted-foreground">
                      {address.fullName}
                      <br />
                      {address.phone}
                      <br />
                      {address.line1}
                      {address.line2 ? `، ${address.line2}` : ""}
                      <br />
                      {address.city}
                      {address.stateProvince
                        ? `، ${address.stateProvince}`
                        : ""}
                      {address.postalCode ? `، ${address.postalCode}` : ""}
                      <br />
                      {address.countryCode === "EG"
                        ? "مصر"
                        : address.countryCode === "AE"
                          ? "الإمارات العربية المتحدة"
                          : address.countryCode}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
