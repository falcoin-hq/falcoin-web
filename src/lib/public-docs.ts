/*
 * The public documents in docs/<locale>/, read when the static pages are
 * built: the same Markdown the repository shows, in each language.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import type { Locale } from "@/i18n/locales";

export const PUBLIC_DOCS = ["security", "privacy"] as const;

export type PublicDoc = (typeof PUBLIC_DOCS)[number];

export function readPublicDoc(locale: Locale, doc: PublicDoc): Promise<string> {
  return readFile(
    path.join(process.cwd(), "docs", locale, `${doc}.md`),
    "utf8",
  );
}
