import Link from "next/link";
import { GiblyLogo } from "@/components/gibly-logo";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";
import { AdminNavigation } from "@/components/admin/admin-navigation";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { signOutAccount } from "../account/actions";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const { session } = await getAuthorizedAdminContext([
    "requests.read",
    "requests.manage",
    "reporting.read",
  ]);
  if (!session) redirect("/sign-in");

  return (
    <div className="min-h-screen bg-surface-subtle text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <Link href="/admin" aria-label="جيبلي - لوحة الإدارة">
            <GiblyLogo size={38} name="Gibly" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {session.user.name}
            </span>
            <Link
              href="/dashboard"
              className="rounded-full border border-border px-4 py-2 text-sm font-bold"
            >
              لوحة العميل
            </Link>
            <form action={signOutAccount}>
              <PendingSubmitButton className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-primary/90">
                تسجيل الخروج
              </PendingSubmitButton>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1600px] lg:grid-cols-[260px_1fr]">
        <aside className="border-b border-border bg-white px-4 py-5 sm:px-6 lg:sticky lg:top-[66px] lg:h-[calc(100vh-66px)] lg:border-r lg:border-b-0 lg:px-4">
          <p className="mb-1 text-lg font-bold">لوحة الإدارة</p>
          <p className="mb-5 text-xs text-muted-foreground">
            إدارة الطلبات والعملاء والعمليات المالية
          </p>
          <AdminNavigation />
        </aside>
        <div className="min-w-0 p-4 sm:p-8">{children}</div>
      </main>
    </div>
  );
}
