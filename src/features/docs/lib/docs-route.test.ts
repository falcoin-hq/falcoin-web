// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

import {
  generateDocsMetadata,
  listDocsParams,
  listDocsPaths,
  resolveDocsPage,
} from "@/features/docs/lib/docs-route";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

function frontmatterOf(locale: string, page: string, key: string): string {
  const source = readFileSync(`docs/${locale}/${page}.md`, "utf8");
  return new RegExp(`^${key}: (.*)$`, "m").exec(source)?.[1] ?? "";
}

const params = (locale: string, slug?: string[]) =>
  Promise.resolve({ locale, slug });

describe("the documentation routes", () => {
  it("find the page a route names, in its language", async () => {
    const { locale, page } = await resolveDocsPage(params("fr", ["security"]));

    expect(locale).toBe("fr");
    expect(page.data.title).toBe(frontmatterOf("fr", "security", "title"));
  });

  it("find the home page of the documentation without a slug", async () => {
    const { page } = await resolveDocsPage(params("en"));
    expect(page.url).toBe("/en/docs");
  });

  it("refuse a language that is not offered, and a page that does not exist", async () => {
    await expect(resolveDocsPage(params("de", ["security"]))).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    await expect(resolveDocsPage(params("en", ["nowhere"]))).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });

  it("prerender every page in every language", () => {
    expect(listDocsParams()).toEqual(
      expect.arrayContaining([
        { locale: "en", slug: [] },
        { locale: "fr", slug: ["privacy"] },
      ]),
    );
    expect(listDocsParams()).toHaveLength(6);
  });

  it("list the path of each page for the sitemap", () => {
    expect(listDocsPaths()).toEqual([
      "docs/",
      "docs/privacy/",
      "docs/security/",
    ]);
  });

  it("name a page and point to both of its versions", async () => {
    const metadata = await generateDocsMetadata({
      params: params("fr", ["privacy"]),
    });

    expect(metadata.title).toBe(
      `${frontmatterOf("fr", "privacy", "title")} · Falcoin`,
    );
    expect(metadata.description).toBe(
      frontmatterOf("fr", "privacy", "description"),
    );
    expect(metadata.alternates).toEqual({
      canonical: "https://v3.falcoin.app/fr/docs/privacy/",
      languages: {
        en: "https://v3.falcoin.app/en/docs/privacy/",
        fr: "https://v3.falcoin.app/fr/docs/privacy/",
        "x-default": "https://v3.falcoin.app/en/docs/privacy/",
      },
    });
  });
});
