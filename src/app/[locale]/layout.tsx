import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getDictionary, isLocale, locales } from "@/i18n";
import { LocaleSwitcher } from "@/components/public/locale-switcher";

// Only /fr and /en exist; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return {
    title: dict.meta.title,
    description: dict.meta.description,
    alternates: { languages: { fr: "/fr", en: "/en" } },
  };
}

export default async function PublicLayout({
  children,
  params,
}: Props & { children: React.ReactNode }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href={`/${locale}`} className="text-lg font-bold">
            🎬 {dict.siteName}
          </Link>
          {/* useSearchParams in the switcher needs a Suspense boundary */}
          <Suspense>
            <LocaleSwitcher
              locale={locale}
              label={dict.switchLanguage}
              ariaLabel={dict.switchLanguageLabel}
            />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">{children}</main>

      <footer className="text-muted-foreground border-t">
        <div className="mx-auto max-w-3xl px-4 py-4 text-xs">
          {dict.tmdbNotice}{" "}
          <a
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            themoviedb.org
          </a>
        </div>
      </footer>
    </div>
  );
}
