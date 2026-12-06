import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Globe2,
  ImagePlus,
  Link2,
  PackageCheck,
  PackageSearch,
  Search,
  Truck,
} from "lucide-react";
import { cookies } from "next/headers";
import { LanguageToggle } from "@/components/language-toggle";
import { GiblyLogo } from "@/components/gibly-logo";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";
import { ScrollRevealObserver } from "@/components/scroll-reveal-observer";
import { messages, normalizeLocale } from "@/lib/i18n";

export default async function Home() {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get("gibly_locale")?.value);
  const t = messages[locale];
  const isArabic = locale === "ar";

  const categories = isArabic
    ? [
        "إلكترونيات",
        "أزياء",
        "جمال",
        "المنزل والمعيشة",
        "الصحة",
        "منتجات متخصصة",
      ]
    : [
        "Electronics",
        "Fashion",
        "Beauty",
        "Home & Living",
        "Health",
        "Specialty Items",
      ];

  const steps = [
    {
      icon: PackageSearch,
      number: "01",
      title: t.stepOneTitle,
      description: t.stepOneDescription,
    },
    {
      icon: Search,
      number: "02",
      title: t.stepTwoTitle,
      description: t.stepTwoDescription,
    },
    {
      icon: PackageCheck,
      number: "03",
      title: t.stepThreeTitle,
      description: t.stepThreeDescription,
    },
    {
      icon: Truck,
      number: "04",
      title: t.stepFourTitle,
      description: t.stepFourDescription,
    },
  ];

  const brands = [
    {
      name: "SHEIN",
      logo: "shein",
      className: "font-black tracking-[0.12em] text-[#111111]",
    },
    {
      name: "amazon",
      logo: "amazon",
      className: "font-bold lowercase tracking-tight text-[#232f3e]",
    },
    {
      name: "ZARA",
      logo: "zara",
      className: "font-serif font-bold tracking-[0.16em] text-[#111111]",
    },
    {
      name: "H&M",
      logo: "hm",
      className: "font-black tracking-tight text-[#e50010]",
    },
    {
      name: "NIKE",
      logo: "nike",
      className: "font-black italic tracking-tight text-black",
    },
    {
      name: "adidas",
      logo: "adidas",
      className: "font-black lowercase tracking-tight text-[#111111]",
    },
    {
      name: "APPLE",
      logo: "apple",
      className: "font-bold tracking-[0.22em] text-[#555555]",
    },
    {
      name: "SEPHORA",
      logo: "sephora",
      className: "font-black tracking-[0.08em] text-[#202020]",
    },
    {
      name: "IKEA",
      logo: "ikea",
      className:
        "rounded-sm bg-[#ffda1a] px-3 py-1 font-black italic tracking-tight text-[#0051ba]",
    },
    {
      name: "noon",
      logo: "noon",
      className:
        "rounded-full bg-[#fff4bf] px-3 py-1 font-bold lowercase tracking-tight text-[#9a7200]",
    },
    {
      name: "NAMSHI",
      logo: "namshi",
      className: "font-black tracking-[0.14em] text-[#a42d68]",
    },
  ];

  const faqs = [
    { question: t.faqOneQuestion, answer: t.faqOneAnswer },
    { question: t.faqTwoQuestion, answer: t.faqTwoAnswer },
    { question: t.faqThreeQuestion, answer: t.faqThreeAnswer },
    { question: t.faqFourQuestion, answer: t.faqFourAnswer },
  ];

  return (
    <ScrollRevealObserver>
      <main className="min-h-screen overflow-hidden bg-surface-warm text-foreground">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
          <a
            href="#"
            className="flex items-center gap-3"
            aria-label={t.brandName}
          >
            <GiblyLogo size={44} name={t.brandName} />
          </a>
          <div className="hidden items-center gap-7 text-sm font-medium md:flex">
            <a
              href="#how-it-works"
              className="transition-colors hover:text-brand-gold-strong"
            >
              {t.navHow}
            </a>
            <a
              href="#categories"
              className="transition-colors hover:text-brand-gold-strong"
            >
              {t.navCategories}
            </a>
            <a
              href="#tracking"
              className="transition-colors hover:text-brand-gold-strong"
            >
              {t.navTracking}
            </a>
            <a
              href="#faq"
              className="transition-colors hover:text-brand-gold-strong"
            >
              {t.navFaq}
            </a>
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle locale={locale} label={t.changeLanguage} />
            <a
              href="/sign-in?callbackUrl=/requests/new"
              className="hidden h-10 items-center rounded-full border border-border px-4 text-sm font-semibold text-foreground sm:inline-flex"
            >
              {locale === "ar" ? "تسجيل الدخول" : "Sign in"}
            </a>
            <a
              href="/dashboard"
              className="hidden h-10 items-center rounded-full border border-border px-4 text-sm font-semibold text-foreground md:inline-flex"
            >
              {locale === "ar" ? "لوحة العميل" : "Dashboard"}
            </a>
            <a
              href="/requests/new"
              className="inline-flex h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
            >
              {t.requestProduct}
            </a>
          </div>
        </nav>

        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:px-10 lg:pb-24 lg:pt-20">
          <div data-scroll-reveal>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface-warm px-3 py-2 text-xs font-semibold text-brand-gold-strong">
              <Globe2 className="size-4" />
              {t.international}
            </div>
            <h1 className="max-w-3xl text-5xl font-semibold leading-[1.05] tracking-[-0.055em] sm:text-6xl lg:text-[78px]">
              {t.heroTitleOne}
              <br />
              <span className="text-brand-gold-strong">{t.heroTitleTwo}</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-muted-foreground">
              {t.heroDescription}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                id="request"
                href="/requests/new"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-gold px-6 text-sm font-bold text-white transition-colors hover:bg-brand-gold-hover"
              >
                {t.requestProduct}
                <ArrowRight
                  className={`size-4 ${isArabic ? "rotate-180" : ""}`}
                />
              </a>
              <a
                href="#how-it-works"
                className="inline-flex h-12 items-center justify-center rounded-full border border-border px-6 text-sm font-bold transition-colors hover:bg-surface-subtle"
              >
                {t.seeHow}
              </a>
            </div>
          </div>

          <div
            data-scroll-reveal
            className="relative mx-auto w-full max-w-[560px]"
            style={{ animationDelay: "100ms" }}
          >
            <div className="absolute -left-5 top-10 size-28 rounded-full bg-brand-gold-soft" />
            <div className="absolute -right-8 bottom-12 size-36 rounded-full border border-border" />
            <div className="relative rounded-[32px] border border-border bg-white p-6 shadow-[0_24px_70px_rgba(11,59,56,.12)] sm:p-8">
              <div className="flex items-start gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-gold-soft text-brand-gold-strong">
                  <PackageSearch className="size-6" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-gold-strong">
                    {isArabic ? "طلب سهل وسريع" : "A simple way to shop"}
                  </p>
                  <h2 className="mt-2 text-xl font-bold">
                    {isArabic
                      ? "أرسل رابط المنتج والباقي علينا"
                      : "Share a product link. We'll take it from there."}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {isArabic
                      ? "نراجع طلبك ونرسل لك عرض السعر قبل أي شراء."
                      : "We review your request and send a quote before purchasing."}
                  </p>
                </div>
              </div>

              <form action="/requests/new" method="get" className="mt-6">
                <label
                  htmlFor="quick-product-url"
                  className="text-sm font-semibold"
                >
                  {isArabic
                    ? "رابط المنتج (اختياري)"
                    : "Product link (optional)"}
                </label>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                  <div className="relative min-w-0 flex-1">
                    <Link2 className="absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      id="quick-product-url"
                      name="productUrl"
                      type="url"
                      dir="ltr"
                      autoComplete="url"
                      placeholder={
                        isArabic
                          ? "الصق رابط المنتج هنا"
                          : "Paste a product link"
                      }
                      className="h-12 w-full rounded-xl border border-border bg-white ps-11 pe-4 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-brand-gold"
                    />
                  </div>
                  <PendingSubmitButton
                    pendingLabel={
                      isArabic ? "جارٍ فتح الطلب..." : "Opening request..."
                    }
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary/90"
                  >
                    {isArabic ? "ابدأ الطلب" : "Start request"}
                    <ArrowRight
                      className={`size-4 ${isArabic ? "rotate-180" : ""}`}
                    />
                  </PendingSubmitButton>
                </div>
              </form>

              <a
                href="/requests/new"
                className="mt-4 inline-flex text-sm font-semibold text-brand-gold-strong underline-offset-4 hover:underline"
              >
                {isArabic
                  ? "ما عندك رابط؟ اكتب وصف المنتج بدلًا منه"
                  : "No link? Describe the product instead"}
              </a>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-5 text-xs font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Link2 className="size-3.5" />
                  {isArabic ? "رابط" : "Link"}
                </span>
                <span aria-hidden="true" className="text-border">
                  •
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ImagePlus className="size-3.5" />
                  {isArabic ? "صورة" : "Image"}
                </span>
                <span aria-hidden="true" className="text-border">
                  •
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="size-3.5" />
                  {isArabic ? "وصف" : "Description"}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          className="border-y border-border bg-background"
        >
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
            <div data-scroll-reveal className="mb-12 max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold-strong">
                {t.howEyebrow}
              </p>
              <h2 className="mt-3 text-4xl font-semibold tracking-[-0.035em]">
                {t.howTitle}
              </h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => (
                <article
                  key={step.number}
                  data-scroll-reveal
                  style={{ animationDelay: `${index * 85}ms` }}
                  className="motion-card rounded-2xl border border-border bg-white p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-11 place-items-center rounded-full bg-brand-gold-soft text-brand-gold-strong">
                      <step.icon className="size-5" />
                    </span>
                    <span className="text-xs font-bold text-muted-foreground">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-8 text-lg font-bold">{step.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {step.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          aria-label={isArabic ? "علامات تجارية عالمية" : "Global brands"}
          className="border-y border-border bg-white py-12"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div data-scroll-reveal className="mb-8 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold-strong">
                {isArabic ? "متاجرك المفضلة" : "Your favorite stores"}
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
                {isArabic
                  ? "اطلب من أشهر العلامات العالمية"
                  : "Shop your favorite global brands"}
              </h2>
            </div>
            <div
              data-scroll-reveal
              className="brand-marquee-window overflow-hidden"
              dir="ltr"
            >
              <div className="brand-marquee flex w-max items-center">
                {[0, 1].map((group) => (
                  <ul
                    key={group}
                    aria-hidden={group === 1}
                    className="m-0 flex shrink-0 list-none items-center gap-14 px-14 py-0"
                  >
                    {brands.map((brand) => (
                      <li
                        key={brand.name}
                        className="whitespace-nowrap text-xl sm:text-2xl"
                      >
                        <span
                          className={`flex items-center gap-2 ${brand.className}`}
                        >
                          <Image
                            src={`/brand-logos/${brand.logo}.png`}
                            alt=""
                            aria-hidden="true"
                            width={32}
                            height={32}
                            unoptimized
                            className="size-8 shrink-0 object-contain"
                          />
                          <span>{brand.name}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="categories" className="bg-white">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
            <div
              data-scroll-reveal
              className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold-strong">
                  {t.categoriesEyebrow}
                </p>
                <h2 className="mt-3 text-4xl font-semibold tracking-[-0.035em]">
                  {t.categoriesTitle}
                </h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-muted-foreground">
                {t.categoriesDescription}
              </p>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              {categories.map((category, index) => (
                <article
                  key={category}
                  data-scroll-reveal
                  style={{ animationDelay: `${index * 60}ms` }}
                  className="motion-card flex min-h-32 flex-col justify-between rounded-2xl border border-border bg-white p-4"
                >
                  <PackageSearch className="size-5 text-brand-gold-strong" />
                  <h3 className="text-sm font-semibold">{category}</h3>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="tracking"
          className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10"
        >
          <div className="grid gap-8 rounded-[28px] border border-border bg-white p-6 sm:p-10 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
            <div data-scroll-reveal>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold-strong">
                {t.trackingEyebrow}
              </p>
              <h2 className="mt-3 text-4xl font-semibold tracking-[-0.035em]">
                {t.trackingTitle}
              </h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground">
                {t.trackingDescription}
              </p>
            </div>
            <div
              data-scroll-reveal
              style={{ animationDelay: "100ms" }}
              className="rounded-2xl border border-border bg-white p-5"
            >
              {[
                [t.trackingRequest, t.submitted, true],
                [t.trackingReview, t.inProgress, true],
                [t.trackingQuotation, t.waitingCustomer, false],
                [t.trackingShipment, t.availableAfterPurchase, false],
              ].map(([title, status, complete], index) => (
                <div
                  key={String(title)}
                  className="grid grid-cols-[28px_1fr_auto] items-center gap-3 border-b border-border py-4 last:border-0"
                >
                  <span
                    className={`grid size-7 place-items-center rounded-full ${complete ? "bg-brand-gold text-white" : "border border-border text-muted-foreground"}`}
                  >
                    {complete ? <CheckCircle2 className="size-4" /> : index + 1}
                  </span>
                  <span className="text-sm font-bold">{title}</span>
                  <span className="text-xs text-muted-foreground">
                    {status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="border-t border-border">
          <div className="mx-auto max-w-4xl px-5 py-20 sm:px-8">
            <div data-scroll-reveal>
              <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-brand-gold-strong">
                {t.faqEyebrow}
              </p>
              <h2 className="mt-3 text-center text-4xl font-semibold tracking-[-0.035em]">
                {t.faqTitle}
              </h2>
            </div>
            <div
              data-scroll-reveal
              style={{ animationDelay: "100ms" }}
              className="mt-10 divide-y divide-border border-y border-border"
            >
              {faqs.map((faq) => (
                <details key={faq.question} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-bold">
                    {faq.question}
                    <span className="grid size-7 shrink-0 place-items-center rounded-full border border-border text-lg font-normal">
                      +
                    </span>
                  </summary>
                  <p className="max-w-2xl pt-4 pe-12 text-sm leading-7 text-muted-foreground">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
            <div className="flex items-center gap-3">
              <GiblyLogo size={36} name={t.brandName} />
            </div>
            <p className="text-xs text-muted-foreground">{t.footerTagline}</p>
            <p className="text-xs text-muted-foreground">© Gibly</p>
          </div>
        </footer>
      </main>
    </ScrollRevealObserver>
  );
}
