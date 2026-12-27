/*
 * What the public pages under /en/ and /fr/ share: reading the language from
 * the route, the absolute URL of each page in each language, and the
 * metadata that names each page and links its versions.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/locales";
import { SITE_ORIGIN } from "@/lib/site";

export type LocalePageProps = { params: Promise<{ locale: string }> };

type Languages = Record<Locale | "x-default", string>;

type Alternates = { canonical: string; languages: Languages };

type DocumentNamespace = "public.security" | "public.privacy";

export const PUBLIC_PAGE_PATHS = ["", "security/", "privacy/"] as const;

type PublicPagePath = (typeof PUBLIC_PAGE_PATHS)[number];

export function publicPageUrl(locale: Locale, path: PublicPagePath): string {
  return `${SITE_ORIGIN}/${locale}/${path}`;
}

export function publicPageLanguages(path: PublicPagePath): Languages {
  return {
    en: publicPageUrl("en", path),
    fr: publicPageUrl("fr", path),
    "x-default": publicPageUrl(DEFAULT_LOCALE, path),
  };
}

export async function localeParam(
  params: LocalePageProps["params"],
): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}

function alternates(locale: Locale, path: PublicPagePath): Alternates {
  return {
    canonical: publicPageUrl(locale, path),
    languages: publicPageLanguages(path),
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
  path: PublicPagePath,
): (props: LocalePageProps) => Promise<Metadata> {
  return async ({ params }) => {
    const locale = await localeParam(params);
    const t = await getTranslations({ locale, namespace });
    return { title: t("metaTitle"), alternates: alternates(locale, path) };
  };
}
