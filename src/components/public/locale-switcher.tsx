"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { Locale } from "@/i18n/config";

type LocaleSwitcherProps = {
  locale: Locale;
  label: string;
  ariaLabel: string;
};

/** Switches /fr/... ⇄ /en/... keeping the path and the answers (query string). */
export function LocaleSwitcher({ locale, label, ariaLabel }: LocaleSwitcherProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const target: Locale = locale === "fr" ? "en" : "fr";

  // The root layout is shared with the admin; keep <html lang> in sync here.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const rest = pathname.replace(/^\/(fr|en)(?=\/|$)/, "");
  const query = searchParams.toString();
  const href = `/${target}${rest}${query ? `?${query}` : ""}`;

  return (
    <Link
      href={href}
      hrefLang={target}
      aria-label={ariaLabel}
      className="rounded-md border px-3 py-1 text-sm hover:bg-muted"
    >
      {label}
    </Link>
  );
}
