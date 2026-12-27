import { describe, expect, it, vi } from "vitest";

import {
  documentMetadata,
  generateLandingMetadata,
  localeParam,
} from "@/i18n/public-page";
import { frMessage } from "@/test/intl";

vi.mock(
  "next-intl/server",
  async () => (await import("@/test/server-intl")).serverIntlModule,
);
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const params = (locale: string): Promise<{ locale: string }> =>
  Promise.resolve({ locale });

describe("the public page helpers", () => {
  it("read the language of the route, and refuse one that is not offered", async () => {
    await expect(localeParam(params("fr"))).resolves.toBe("fr");
    await expect(localeParam(params("de"))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("name the landing page and point to it in both languages", async () => {
    const landing = await generateLandingMetadata({ params: params("fr") });

    expect(landing.title).toBe(frMessage("public.landing.metaTitle"));
    expect(landing.description).toBe(frMessage("public.landing.lead"));
    expect(landing.alternates).toEqual({
      canonical: "/fr/",
      languages: { en: "/en/", fr: "/fr/", "x-default": "/" },
    });
  });

  it("name a document page and point to it in both languages", async () => {
    const security = await documentMetadata(
      "public.security",
      "security/",
    )({ params: params("en") });

    expect(security.title).toBe("Security center · Falcoin");
    expect(security.alternates).toMatchObject({
      canonical: "/en/security/",
      languages: { fr: "/fr/security/" },
    });
  });
});
