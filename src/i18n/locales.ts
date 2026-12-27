import { z } from "@/lib/zod";

export const LOCALES = ["en", "fr"] as const;

const localeSchema = z.enum(LOCALES);

export type Locale = z.infer<typeof localeSchema>;

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_STORAGE_KEY = "app.locale";

export function isLocale(value: unknown): value is Locale {
  return localeSchema.safeParse(value).success;
}
