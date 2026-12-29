import { describe, expect, it } from "vitest";

import { buildSitemap } from "@/features/public/lib/sitemap";

describe("buildSitemap", () => {
  it("lists every page given in both languages, each pointing to the other", () => {
    const sitemap = buildSitemap(["", "docs/security/"]);

    expect(sitemap.map((entry) => entry.url)).toEqual([
      "https://v3.falcoin.app/en/",
      "https://v3.falcoin.app/fr/",
      "https://v3.falcoin.app/en/docs/security/",
      "https://v3.falcoin.app/fr/docs/security/",
    ]);
    expect(sitemap[3]?.alternates).toEqual({
      languages: {
        en: "https://v3.falcoin.app/en/docs/security/",
        fr: "https://v3.falcoin.app/fr/docs/security/",
        "x-default": "https://v3.falcoin.app/en/docs/security/",
      },
    });
  });
});
