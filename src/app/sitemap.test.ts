// @vitest-environment node
import { describe, expect, it } from "vitest";

import sitemap, { dynamic } from "@/app/sitemap";

describe("the sitemap route", () => {
  it("is written once, at build time, with the landing page and every page of the documentation", () => {
    expect(dynamic).toBe("force-static");
    expect(sitemap().map((entry) => entry.url)).toEqual([
      "https://v3.falcoin.app/en/",
      "https://v3.falcoin.app/fr/",
      "https://v3.falcoin.app/en/docs/",
      "https://v3.falcoin.app/fr/docs/",
      "https://v3.falcoin.app/en/docs/privacy/",
      "https://v3.falcoin.app/fr/docs/privacy/",
      "https://v3.falcoin.app/en/docs/security/",
      "https://v3.falcoin.app/fr/docs/security/",
    ]);
  });
});
