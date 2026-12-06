import Link from "next/link";
import { GiblyLogo } from "@/components/gibly-logo";
import { signOutAccount } from "../account/actions";

export default function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-white/95 px-5 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <Link href="/dashboard" aria-label="جيبلي - لوحة العميل">
            <GiblyLogo size={38} name="Gibly" />
          </Link>

          <nav
            aria-label="القائمة الرئيسية"
            className="order-3 flex w-full flex-wrap gap-1 border-t border-border pt-2 text-sm font-semibold md:order-none md:w-auto md:border-0 md:pt-0"
          >
            {[
              ["لوحة العميل", "/dashboard"],
              ["الطلبات", "/dashboard/requests"],
              ["عروض الأسعار", "/dashboard/quotations"],
              ["الطلبات الشرائية", "/dashboard/orders"],
            ].map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="rounded-full px-3 py-2 text-foreground transition-colors hover:bg-brand-gold-soft hover:text-brand-gold-strong"
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-2">
            <Link
              href="/requests/new"
              className="hidden rounded-full bg-brand-gold px-4 py-2.5 text-sm font-bold text-foreground sm:inline-flex"
            >
              اطلب منتجًا
            </Link>
            <Link
              href="/account"
              className="rounded-full border border-border px-4 py-2.5 text-sm font-bold"
            >
              حسابي
            </Link>
            <form action={signOutAccount}>
              <button
                type="submit"
                className="rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary/90"
              >
                تسجيل الخروج
              </button>
            </form>
          </div>
        </div>
      </header>
      {children}
    </>
  );
}
