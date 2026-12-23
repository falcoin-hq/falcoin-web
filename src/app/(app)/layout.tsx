/*
 * The root of the app pages, which share one URL whatever the language: the
 * static HTML holds no text, and the language is resolved in the browser.
 */
import type { Metadata } from "next";

import { AuthFailureToasts } from "@/components/auth/auth-failure-toasts";
import { AuthProvider } from "@/components/auth/auth-provider";
import { Document } from "@/components/layout/document";
import { NewVersionBanner } from "@/components/layout/new-version-banner";
import { DEFAULT_LOCALE } from "@/i18n/locales";
import { LocaleProvider } from "@/i18n/locale-provider";

export const metadata: Metadata = {
  title: "Falcoin",
  robots: { index: false, follow: false },
};

export default function AppRootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <Document lang={DEFAULT_LOCALE}>
      <AuthProvider>
        <LocaleProvider>
          <AuthFailureToasts />
          <NewVersionBanner />
          {children}
        </LocaleProvider>
      </AuthProvider>
    </Document>
  );
}
