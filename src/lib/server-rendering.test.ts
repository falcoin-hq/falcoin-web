/**
 * @vitest-environment node
 */
import { describe, expect, it } from "vitest";

import {
  getAuthCallbackError,
  isPasswordRecoveryCallback,
} from "@/lib/auth-callback";
import { readStoredValue, storeValue } from "@/lib/browser-storage";
import { detectCountry } from "@/lib/country";
import { isLocalEnvironment } from "@/lib/environment";

describe("modules imported while prerendering, where there is no window", () => {
  it("captures no callback", () => {
    expect(getAuthCallbackError()).toBeNull();
    expect(isPasswordRecoveryCallback()).toBe(false);
  });

  it("treats the build as a remote environment", () => {
    expect(isLocalEnvironment()).toBe(false);
  });

  it("stores nothing, and reads nothing back", () => {
    storeValue("app.locale", "fr");
    expect(readStoredValue("app.locale")).toBeNull();
  });
});

describe("detecting the country without a window", () => {
  it("asks Cloudflare without a cache to read", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response("loc=FR\n", { status: 200 })) as typeof fetch;

    try {
      await expect(detectCountry()).resolves.toBe("FR");
    } finally {
      globalThis.fetch = original;
    }
  });
});
