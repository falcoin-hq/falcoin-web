/*
 * Wraps a component in the English messages, or the French ones when a test
 * asks for them, as the LocaleProvider would once they are loaded.
 */
import en from "@messages/en.json";
import fr from "@messages/fr.json";
import { NextIntlClientProvider } from "next-intl";
import type * as React from "react";

import type { Messages } from "@/i18n/load-messages";
import type { Locale } from "@/i18n/locales";

const MESSAGES: Record<Locale, Messages> = { en, fr };

type Tree = { [key: string]: string | Tree };

export type IntlWrapperProps = {
  locale?: Locale;
  children: React.ReactNode;
};

export function IntlWrapper({
  locale = "en",
  children,
}: IntlWrapperProps): React.JSX.Element {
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

function messageIn(tree: Tree, key: string): string {
  const value = key
    .split(".")
    .reduce<string | Tree | undefined>(
      (node, part) => (typeof node === "object" ? node[part] : undefined),
      tree,
    );
  if (typeof value !== "string") throw new Error(`No message ${key}`);
  return value;
}

export function frMessage(key: string): string {
  return messageIn(fr, key);
}
