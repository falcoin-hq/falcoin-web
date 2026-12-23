import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/locales";

export type LocaleSources = {
  accountLocale: unknown;
  savedLocale: unknown;
  browserLanguages: readonly string[];
};

function firstSupportedLanguage(languages: readonly string[]): Locale | null {
  for (const language of languages) {
    const primary = language.toLowerCase().split("-")[0];
    if (isLocale(primary)) return primary;
  }
  return null;
}

export function resolveLocale({
  accountLocale,
  savedLocale,
  browserLanguages,
}: LocaleSources): Locale {
  if (isLocale(accountLocale)) return accountLocale;
  if (isLocale(savedLocale)) return savedLocale;
  return firstSupportedLanguage(browserLanguages) ?? DEFAULT_LOCALE;
}
