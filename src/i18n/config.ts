export const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** Language code sent to TMDB for each locale */
export const tmdbLanguage: Record<Locale, string> = {
  fr: "fr-FR",
  en: "en-US",
};
