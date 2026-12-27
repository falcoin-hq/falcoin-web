import { describe, expect, it } from "vitest";

import sitemap, { dynamic } from "@/app/sitemap";
import { buildSitemap } from "@/features/public/lib/sitemap";

describe("the sitemap route", () => {
  it("is written once, at build time, with the public pages", () => {
    expect(dynamic).toBe("force-static");
    expect(sitemap()).toEqual(buildSitemap());
  });
});
