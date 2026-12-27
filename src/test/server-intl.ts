/*
 * A stand-in for next-intl/server, backed by the real message files, so the
 * public pages can be rendered as plain async functions in a test.
 */
import en from "@messages/en.json";
import fr from "@messages/fr.json";
import { createTranslator } from "next-intl";
import { vi } from "vitest";

const MESSAGES = { en, fr } as const;

type TranslatorRequest = { locale: "en" | "fr"; namespace: string };

export const serverIntlModule = {
  setRequestLocale: vi.fn(),
  getTranslations: async ({
    locale,
    namespace,
  }: TranslatorRequest): Promise<ReturnType<typeof createTranslator>> =>
    createTranslator({
      locale,
      messages: MESSAGES[locale],
      namespace: namespace as never,
    }),
};
