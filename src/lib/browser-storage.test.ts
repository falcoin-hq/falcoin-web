import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readStoredValue, storeValue } from "@/lib/browser-storage";
import { detectCountry } from "@/lib/country";

const storage = Object.getOwnPropertyDescriptor(window, "localStorage");

describe("a browser that keeps storage", () => {
  it("reads back what was stored, and nothing for an unknown key", () => {
    storeValue("app.locale", "fr");

    expect(readStoredValue("app.locale")).toBe("fr");
    expect(readStoredValue("app.unknown")).toBeNull();
  });
});

describe("a browser that refuses storage", () => {
  beforeEach(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });
  });

  afterEach(() => {
    if (storage) Object.defineProperty(window, "localStorage", storage);
    vi.restoreAllMocks();
  });

  it("forgets what it is given rather than failing", () => {
    expect(() => storeValue("app.locale", "fr")).not.toThrow();
    expect(readStoredValue("app.locale")).toBeNull();
  });

  it("still detects the country, without caching it", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("loc=DE\n", { status: 200 }),
    );

    await expect(detectCountry()).resolves.toBe("DE");
  });
});
