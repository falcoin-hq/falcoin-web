import { describe, expect, it } from "vitest";

import { buildSitemap } from "@/features/public/lib/sitemap";

describe("buildSitemap", () => {
  it("lists every public page in both languages, each pointing to the other", () => {
    const sitemap = buildSitemap();

    expect(sitemap.map((entry) => entry.url)).toEqual([
      "https://v3.falcoin.app/en/",
      "https://v3.falcoin.app/fr/",
      "https://v3.falcoin.app/en/security/",
      "https://v3.falcoin.app/fr/security/",
      "https://v3.falcoin.app/en/privacy/",
      "https://v3.falcoin.app/fr/privacy/",
    ]);
    expect(sitemap[3]?.alternates).toEqual({
      languages: {
        en: "https://v3.falcoin.app/en/security/",
        fr: "https://v3.falcoin.app/fr/security/",
        "x-default": "https://v3.falcoin.app/en/security/",
      },
    });
  });

  it("leaves out the app pages", () => {
    const urls = buildSitemap().map((entry) => entry.url);
    expect(
      urls.some((url) => /\/(home|login|settings|start)\//.test(url)),
    ).toBe(false);
  });
});
