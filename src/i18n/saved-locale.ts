import { LOCALE_STORAGE_KEY, type Locale } from "@/i18n/locales";

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readSavedLocale(): string | null {
  return storage()?.getItem(LOCALE_STORAGE_KEY) ?? null;
}

export function saveLocale(locale: Locale): void {
  storage()?.setItem(LOCALE_STORAGE_KEY, locale);
}
