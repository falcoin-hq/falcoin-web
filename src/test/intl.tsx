/*
 * Wraps a component in the English messages, or the French ones when a test
 * asks for them, as the LocaleProvider would once they are loaded.
 */
import * as React from "react";
import { NextIntlClientProvider } from "next-intl";

import en from "../../messages/en.json";
import fr from "../../messages/fr.json";
import type { Locale } from "@/i18n/locales";
import type { Messages } from "@/i18n/load-messages";

const MESSAGES: Record<Locale, Messages> = { en, fr: fr as Messages };

export function IntlWrapper({
  locale = "en",
  children,
}: {
  locale?: Locale;
  children: React.ReactNode;
}) {
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={MESSAGES[locale]}
      timeZone="UTC"
    >
      {children}
    </NextIntlClientProvider>
  );
}

type Tree = { [key: string]: string | Tree };

export function frMessage(key: string): string {
  const value = key
    .split(".")
    .reduce<string | Tree | undefined>(
      (node, part) => (typeof node === "object" ? node[part] : undefined),
      fr as Tree,
    );
  if (typeof value !== "string") throw new Error(`No French message ${key}`);
  return value;
}
