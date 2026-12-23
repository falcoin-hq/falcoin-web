/*
 * The root of the public pages, prerendered once per language under /en/ and
 * /fr/, with their text already in the static HTML.
 */
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

import { Document } from "@/components/layout/document";
import { PublicShell } from "@/components/public/public-shell";
import { LOCALES } from "@/i18n/locales";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function PublicRootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(LOCALES, locale)) notFound();
  setRequestLocale(locale);

  return (
    <Document lang={locale}>
      <NextIntlClientProvider locale={locale}>
        <PublicShell locale={locale}>{children}</PublicShell>
      </NextIntlClientProvider>
    </Document>
  );
}
