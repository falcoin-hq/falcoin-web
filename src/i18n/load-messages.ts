import type en from "@messages/en.json";

import type { Locale } from "@/i18n/locales";

export type Messages = typeof en;

const loaders: Record<Locale, () => Promise<{ default: Messages }>> = {
  en: () => import("@messages/en.json"),
  fr: () => import("@messages/fr.json"),
};

export async function loadMessages(locale: Locale): Promise<Messages> {
  return (await loaders[locale]()).default;
}
