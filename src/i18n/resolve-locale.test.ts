import { describe, expect, it } from "vitest";

import { isLocale } from "@/i18n/locales";
import { resolveLocale } from "@/i18n/resolve-locale";

describe("resolveLocale", () => {
  it("follows the account language first", () => {
    expect(
      resolveLocale({
        accountLocale: "fr",
        savedLocale: "en",
        browserLanguages: ["en-US"],
      }),
    ).toBe("fr");
  });

  it("then the language last chosen on this device", () => {
    expect(
      resolveLocale({
        accountLocale: undefined,
        savedLocale: "fr",
        browserLanguages: ["en-US"],
      }),
    ).toBe("fr");
  });

  it("then the first browser language it supports", () => {
    expect(
      resolveLocale({
        accountLocale: "de",
        savedLocale: null,
        browserLanguages: ["de-DE", "FR-ca", "en"],
      }),
    ).toBe("fr");
  });

  it("and English when nothing else is known", () => {
    expect(
      resolveLocale({
        accountLocale: null,
        savedLocale: "xx",
        browserLanguages: [],
      }),
    ).toBe("en");
  });
});

describe("isLocale", () => {
  it("knows English and French only", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
