/*
 * A stand-in for next-intl/server, backed by the real message files, so the
 * public pages can be rendered as plain async functions in a test.
 */
import { createTranslator } from "next-intl";
import { vi } from "vitest";

import en from "../../messages/en.json";
import fr from "../../messages/fr.json";

const MESSAGES = { en, fr } as const;

export const setRequestLocale = vi.fn();

export async function getTranslations({
  locale,
  namespace,
}: {
  locale: "en" | "fr";
  namespace: string;
}) {
  return createTranslator({
    locale,
    messages: MESSAGES[locale],
    namespace: namespace as never,
  });
}

export const serverIntlModule = { getTranslations, setRequestLocale };
