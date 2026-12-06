"use client";

import {
  ClipboardList,
  FileText,
  LayoutDashboard,
  ShoppingCart,
  UserCog,
  Users,
  WalletCards,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navigationItems = [
  { label: "نظرة عامة", href: "/admin", icon: LayoutDashboard },
  { label: "طلبات المنتجات", href: "/admin/requests", icon: ClipboardList },
  { label: "عروض الأسعار", href: "/admin/quotations", icon: FileText },
  { label: "الطلبات الشرائية", href: "/admin/orders", icon: ShoppingCart },
  { label: "العملاء", href: "/admin/customers", icon: Users },
  { label: "الموظفون والصلاحيات", href: "/admin/employees", icon: UserCog },
  { label: "المالية", href: "/admin/finance", icon: WalletCards },
];

export function AdminNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="قائمة الإدارة"
      className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0"
    >
      {navigationItems.map(({ label, href, icon: Icon }) => {
        const active =
          pathname === href ||
          (href !== "/admin" && pathname.startsWith(`${href}/`));

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${
              active
                ? "bg-brand-gold-soft text-brand-gold-strong"
                : "text-foreground hover:bg-muted"
            }`}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
