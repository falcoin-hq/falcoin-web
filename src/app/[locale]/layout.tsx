/*
 * The root of the public pages and of the documentation, prerendered once per
 * language under /en/ and /fr/, with their text already in the static HTML.
 */
import "@/app/globals.css";

import { NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import type * as React from "react";

import { Document } from "@/components/layout/document";
import { type Locale, LOCALES } from "@/i18n/locales";
import { type LocalePageProps, localeParam } from "@/i18n/public-page";

export type LocaleRootLayoutProps = LocalePageProps & {
  children: React.ReactNode;
};

export function generateStaticParams(): { locale: Locale }[] {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleRootLayout({
  children,
  params,
}: LocaleRootLayoutProps): Promise<React.JSX.Element> {
  const locale = await localeParam(params);
  setRequestLocale(locale);

  return (
    <Document lang={locale}>
      <NextIntlClientProvider locale={locale}>
        {children}
      </NextIntlClientProvider>
    </Document>
  );
}
