/*
 * The public documents in docs/<locale>/, read when the static pages are
 * built: the same Markdown the repository shows, in each language.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import type { Locale } from "@/i18n/locales";

export type PublicDoc = "security" | "privacy";

export function readPublicDoc(locale: Locale, doc: PublicDoc): Promise<string> {
  return readFile(
    path.join(process.cwd(), "docs", locale, `${doc}.md`),
    "utf8",
  );
}
