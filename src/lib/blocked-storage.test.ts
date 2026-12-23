import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  readLastAuthMethod,
  writeLastAuthMethod,
} from "@/lib/auth/last-method";
import { detectCountry } from "@/lib/country";

const storage = Object.getOwnPropertyDescriptor(window, "localStorage")!;

beforeEach(() => {
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    get() {
      throw new DOMException("The operation is insecure.", "SecurityError");
    },
  });
});

afterEach(() => {
  Object.defineProperty(window, "localStorage", storage);
  vi.restoreAllMocks();
});

describe("a browser that refuses storage", () => {
  it("forgets the last sign-in method rather than failing", () => {
    expect(() => writeLastAuthMethod("google")).not.toThrow();
    expect(readLastAuthMethod()).toBeNull();
  });

  it("still detects the country, without caching it", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("loc=DE\n", { status: 200 }),
    );

    await expect(detectCountry()).resolves.toBe("DE");
  });
});
