// @vitest-environment node

import { describe, expect, it } from "vitest";

import { source } from "@/features/docs/lib/source";

describe("the documentation source", () => {
  it("serves every page in both languages, under the language prefix", () => {
    const urls = (locale: string) =>
      source
        .getPages(locale)
        .map((page) => page.url)
        .sort();

    expect(urls("en")).toEqual([
      "/en/docs",
      "/en/docs/privacy",
      "/en/docs/security",
    ]);
    expect(urls("fr")).toEqual([
      "/fr/docs",
      "/fr/docs/privacy",
      "/fr/docs/security",
    ]);
  });
});
