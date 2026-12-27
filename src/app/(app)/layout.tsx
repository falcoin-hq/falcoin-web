/*
 * The root of the app pages, which share one URL whatever the language: the
 * static HTML holds no text, and the language is resolved in the browser.
 */
import "@/app/globals.css";

import type { Metadata } from "next";
import type * as React from "react";

import { Document } from "@/components/layout/document";
import { NewVersionBanner } from "@/components/layout/new-version-banner";
import { AuthFailureToasts } from "@/features/auth/components/auth-failure-toasts";
import { AuthProvider } from "@/features/auth/components/auth-provider";
import { LocaleProvider } from "@/i18n/locale-provider";
import { DEFAULT_LOCALE } from "@/i18n/locales";

export const metadata: Metadata = {
  title: "Falcoin",
  robots: { index: false, follow: false },
};

export type AppRootLayoutProps = Readonly<{ children: React.ReactNode }>;

export default function AppRootLayout({
  children,
}: AppRootLayoutProps): React.JSX.Element {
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
