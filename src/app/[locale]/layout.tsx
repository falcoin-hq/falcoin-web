/*
 * The root of the public pages, prerendered once per language under /en/ and
 * /fr/, with their text already in the static HTML.
 */
import "@/app/globals.css";

import { NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import type * as React from "react";

import { Document } from "@/components/layout/document";
import { PublicShell } from "@/features/public/components/public-shell";
import { type Locale, LOCALES } from "@/i18n/locales";
import { type LocalePageProps, localeParam } from "@/i18n/public-page";

export type PublicRootLayoutProps = LocalePageProps & {
  children: React.ReactNode;
};

export function generateStaticParams(): { locale: Locale }[] {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function PublicRootLayout({
  children,
  params,
}: PublicRootLayoutProps): Promise<React.JSX.Element> {
  const locale = await localeParam(params);
  setRequestLocale(locale);

  return (
    <Document lang={locale}>
      <NextIntlClientProvider locale={locale}>
        <PublicShell locale={locale}>{children}</PublicShell>
      </NextIntlClientProvider>
    </Document>
  );
}
