import { notFound } from "next/navigation";

import { isLocale, type Locale } from "@/i18n/locales";

export type LocalePageProps = { params: Promise<{ locale: string }> };

export async function localeParam(
  params: LocalePageProps["params"],
): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}

export type Alternates = {
  canonical: string;
  languages: Record<Locale | "x-default", string>;
};

export function alternates(locale: Locale, path: string): Alternates {
  const pathIn = (option: Locale) => `/${option}/${path}`;

  return {
    canonical: pathIn(locale),
    languages: {
      en: pathIn("en"),
      fr: pathIn("fr"),
      "x-default": "/",
    },
  };
}
