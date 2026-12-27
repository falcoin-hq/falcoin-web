/*
 * What the public pages under /en/ and /fr/ share: reading the language from
 * the route, and the metadata that names each page and its other language.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { isLocale, type Locale } from "@/i18n/locales";

export type LocalePageProps = { params: Promise<{ locale: string }> };

type Alternates = {
  canonical: string;
  languages: Record<Locale | "x-default", string>;
};

type DocumentNamespace = "public.security" | "public.privacy";

export async function localeParam(
  params: LocalePageProps["params"],
): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}

function alternates(locale: Locale, path: string): Alternates {
  const pathIn = (option: Locale): string => `/${option}/${path}`;

  return {
    canonical: pathIn(locale),
    languages: {
      en: pathIn("en"),
      fr: pathIn("fr"),
      "x-default": "/",
    },
  };
}

export async function generateLandingMetadata({
  params,
}: LocalePageProps): Promise<Metadata> {
  const locale = await localeParam(params);
  const t = await getTranslations({ locale, namespace: "public.landing" });
  return {
    title: t("metaTitle"),
    description: t("lead"),
    alternates: alternates(locale, ""),
  };
}

export function documentMetadata(
  namespace: DocumentNamespace,
  path: string,
): (props: LocalePageProps) => Promise<Metadata> {
  return async ({ params }) => {
    const locale = await localeParam(params);
    const t = await getTranslations({ locale, namespace });
    return { title: t("metaTitle"), alternates: alternates(locale, path) };
  };
}
