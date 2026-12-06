import Link from "next/link";
import { GiblyLogo } from "@/components/gibly-logo";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";
import { signOutAccount } from "@/app/account/actions";

const navigationItems = [
  { label: "لوحة العميل", href: "/dashboard" },
  { label: "الطلبات", href: "/dashboard/requests" },
  { label: "عروض الأسعار", href: "/dashboard/quotations" },
  { label: "الطلبات الشرائية", href: "/dashboard/orders" },
] as const;

export function CustomerNavigation({ activeHref }: { activeHref?: string }) {
  return (
    <header
      dir="rtl"
      className="sticky top-0 z-30 border-b border-border bg-white/95 px-4 py-3 backdrop-blur sm:px-5"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard" aria-label="جيبلي - لوحة العميل">
          <GiblyLogo size={38} name="Gibly" />
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/requests/new"
            className="rounded-full bg-brand-gold px-3 py-2 text-sm font-bold text-foreground sm:px-4"
          >
            طلب منتج
          </Link>
          <Link
            href="/account"
            aria-current={activeHref === "/account" ? "page" : undefined}
            className={`rounded-full border border-border px-3 py-2 text-sm font-bold sm:px-4 ${
              activeHref === "/account"
                ? "bg-brand-gold-soft text-brand-gold-strong"
                : ""
            }`}
          >
            حسابي
          </Link>
          <form action={signOutAccount}>
            <PendingSubmitButton className="rounded-full bg-primary px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-primary/90 sm:px-4">
              تسجيل الخروج
            </PendingSubmitButton>
          </form>
        </div>

        <nav
          aria-label="القائمة الرئيسية"
          className="flex w-full flex-wrap gap-1 border-t border-border pt-2 text-sm font-semibold md:w-auto md:border-0 md:pt-0"
        >
          {navigationItems.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              aria-current={activeHref === href ? "page" : undefined}
              className={`rounded-full px-3 py-2 text-foreground transition-colors hover:bg-brand-gold-soft hover:text-brand-gold-strong ${
                activeHref === href
                  ? "bg-brand-gold-soft text-brand-gold-strong"
                  : ""
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
