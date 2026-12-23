import { afterEach, describe, expect, it, vi } from "vitest";

import { readSavedLocale, saveLocale } from "@/i18n/saved-locale";

afterEach(() => vi.restoreAllMocks());

describe("the language saved on this device", () => {
  it("is read back as it was saved", () => {
    expect(readSavedLocale()).toBeNull();
    saveLocale("fr");
    expect(readSavedLocale()).toBe("fr");
  });

  it("reads as none when storage is refused", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(readSavedLocale()).toBeNull();
    expect(() => saveLocale("fr")).not.toThrow();
  });
});
