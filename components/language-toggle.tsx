"use client";

import { Languages } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export function LanguageToggle({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  function changeLanguage() {
    const nextLocale: Locale = locale === "ar" ? "en" : "ar";
    document.cookie = `gibly_locale=${nextLocale}; Path=/; Max-Age=31536000; SameSite=Lax`;
    window.location.reload();
  }

  return (
    <button
      type="button"
      onClick={changeLanguage}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-3 text-sm font-bold text-muted-foreground"
      aria-label={label}
    >
      <Languages className="size-4" />
      <span>{locale === "ar" ? "EN" : "عربي"}</span>
    </button>
  );
}
