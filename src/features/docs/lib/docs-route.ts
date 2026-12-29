/*
 * What the documentation routes share: the page a route names, the static
 * params of every page in every language, and the metadata linking the two
 * versions of a page.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { source } from "@/features/docs/lib/source";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/locales";
import { SITE_ORIGIN } from "@/lib/site";

type DocsParams = { locale: string; slug?: string[] | undefined };

export type DocsRouteProps = { params: Promise<DocsParams> };

export type DocsPage = NonNullable<ReturnType<typeof source.getPage>>;

export type ResolvedDocsPage = { locale: Locale; page: DocsPage };

export async function resolveDocsPage(
  params: DocsRouteProps["params"],
): Promise<ResolvedDocsPage> {
  const { locale, slug = [] } = await params;
  if (!isLocale(locale)) notFound();
  const page = source.getPage(slug, locale);
  if (!page) notFound();
  return { locale, page };
}

export function listDocsParams(): { locale: string; slug: string[] }[] {
  return source.generateParams("slug", "locale");
}

function pathOf(page: DocsPage): string {
  return `${page.url}/`;
}

export function listDocsPaths(): string[] {
  const prefix = `/${DEFAULT_LOCALE}/`;
  return source
    .getPages(DEFAULT_LOCALE)
    .map((page) => pathOf(page).slice(prefix.length));
}

function absoluteUrlOf(page: DocsPage, locale: Locale): string {
  const slugs = page.slugs.map((slug) => `${slug}/`).join("");
  return `${SITE_ORIGIN}/${locale}/docs/${slugs}`;
}

export async function generateDocsMetadata({
  params,
}: DocsRouteProps): Promise<Metadata> {
  const { page } = await resolveDocsPage(params);
  return {
    title: `${page.data.title} · Falcoin`,
    description: page.data.description,
    alternates: {
      canonical: `${SITE_ORIGIN}${pathOf(page)}`,
      languages: {
        en: absoluteUrlOf(page, "en"),
        fr: absoluteUrlOf(page, "fr"),
        "x-default": absoluteUrlOf(page, DEFAULT_LOCALE),
      },
    },
  };
}
