import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getDictionary, isLocale, locales } from "@/i18n";
import { LocaleSwitcher } from "@/components/public/locale-switcher";
import { displayFont } from "@/lib/fonts";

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
          <Link href={`/${locale}`} className="flex items-center gap-2 text-xl">
            <span aria-hidden>🎬</span>
            <span
              className={`${displayFont.className} tracking-wide text-yellow-700`}
            >
              {dict.siteName}
            </span>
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

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        {children}
      </main>

      <footer className="text-muted-foreground border-t">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 text-xs">
          <a
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="The Movie Database (TMDB)"
          >
            <Image
              src="/tmdb-logo.svg"
              alt="TMDB"
              width={92}
              height={12}
              unoptimized
            />
          </a>
          <span>{dict.tmdbNotice}</span>
          <div className="m-auto">
            <span>{dict.credits} </span>
            <a
              target="_blank"
              className="link text-yellow-600 underline"
              href="https://sylvainpillet.com/"
            >
              Sylvain Pillet
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
