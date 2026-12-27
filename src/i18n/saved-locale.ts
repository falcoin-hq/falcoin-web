import { type Locale, LOCALE_STORAGE_KEY } from "@/i18n/locales";
import { readStoredValue, storeValue } from "@/lib/browser-storage";

export function readSavedLocale(): string | null {
  return readStoredValue(LOCALE_STORAGE_KEY);
}

export function saveLocale(locale: Locale): void {
  storeValue(LOCALE_STORAGE_KEY, locale);
}
