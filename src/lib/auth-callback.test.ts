import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { getAuthCallbackError as GetAuthCallbackError } from "@/lib/auth-callback";

async function loadWith(url: string) {
  window.history.replaceState({}, "", url);
  vi.resetModules();
  const loaded: { getAuthCallbackError: typeof GetAuthCallbackError } =
    await import("@/lib/auth-callback");
  return loaded.getAuthCallbackError();
}

beforeEach(() => vi.resetModules());
afterEach(() => window.history.replaceState({}, "", "/"));

describe("auth callback snapshot", () => {
  it("reads an error from the query string", async () => {
    const captured = await loadWith(
      "/login/?error_code=signup_disabled&error_description=Signups+not+allowed",
    );

    expect(captured).toEqual({
      code: "signup_disabled",
      description: "Signups not allowed",
    });
  });

  it("reads an error from the fragment, where Supabase sometimes puts it", async () => {
    const captured = await loadWith(
      "/login/#error=access_denied&error_description=Denied",
    );

    expect(captured).toEqual({ code: "access_denied", description: "Denied" });
  });

  it("prefers error_code over the coarser error key", async () => {
    const captured = await loadWith(
      "/login/?error=server_error&error_code=signup_disabled",
    );

    expect(captured?.code).toBe("signup_disabled");
  });

  it("captures nothing on a clean URL", async () => {
    expect(await loadWith("/login/")).toBeNull();
  });

  it("strips the error keys from the URL it leaves behind", async () => {
    await loadWith("/login/?error_code=signup_disabled&next=%2Fprojects");

    expect(window.location.search).toBe("?next=%2Fprojects");
    expect(window.location.pathname).toBe("/login/");
  });

  it("keeps the rest of the fragment it found the error in", async () => {
    await loadWith("/login/#error=access_denied&state=xyz");

    expect(window.location.hash).toBe("#state=xyz");
  });

  it("keeps the PKCE code a successful callback needs", async () => {
    await loadWith("/login/?code=abc123&error_description=Denied");

    expect(window.location.search).toBe("?code=abc123");
  });
});

describe("the password recovery callback", () => {
  async function recoveryAfter(url: string) {
    window.history.replaceState({}, "", url);
    vi.resetModules();
    const loaded = await import("@/lib/auth-callback");
    return loaded.isPasswordRecoveryCallback();
  }

  it("is recognised from the query string or the fragment", async () => {
    expect(await recoveryAfter("/login/?type=recovery")).toBe(true);
    expect(await recoveryAfter("/login/#type=recovery")).toBe(true);
  });

  it("is not mistaken for a signup confirmation", async () => {
    expect(await recoveryAfter("/login/?type=signup")).toBe(false);
    expect(await recoveryAfter("/login/")).toBe(false);
  });

  it("keeps an error with only a description", async () => {
    expect(await loadWith("/login/#error_description=Expired")).toEqual({
      code: null,
      description: "Expired",
    });
    expect(window.location.hash).toBe("");
  });
});
