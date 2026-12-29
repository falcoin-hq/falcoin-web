/*
 * The public documentation in docs/<locale>/, compiled at build time by
 * fumadocs-mdx and served under /<locale>/docs/, one page tree per language.
 */
import { defineI18n } from "fumadocs-core/i18n";
import { loader } from "fumadocs-core/source";
import { applyMdxPreset } from "fumadocs-mdx/config";
import { defineDocs } from "fumadocs-mdx/macro";

import { remarkEnglishHeadingIds } from "@/features/docs/lib/remark-english-heading-ids";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/locales";

const docs = defineDocs({
  dir: "docs",
  docs: {
    files: ["**/*.md"],
    mdxOptions: applyMdxPreset({
      remarkPlugins: (plugins) => [remarkEnglishHeadingIds, ...plugins],
    }),
  },
});

const docsI18n = defineI18n({
  languages: [...LOCALES],
  defaultLanguage: DEFAULT_LOCALE,
  parser: "dir",
  fallbackLanguage: null,
});

export const source = loader(docs.toFumadocsSource(), {
  baseUrl: "/docs",
  i18n: docsI18n,
});
