import { afterEach, describe, expect, it } from "vitest";

import { authCallbackUrl } from "@/features/auth/lib/site-url";

afterEach(() => window.history.replaceState({}, "", "/"));

describe("authCallbackUrl", () => {
  it("points back at the origin the user is on", () => {
    expect(authCallbackUrl()).toBe(`${window.location.origin}/login/`);
  });

  it("keeps the trailing slash the static export serves", () => {
    expect(authCallbackUrl()).toMatch(/\/login\/$/);
  });

  it("comes back to another page when asked", () => {
    expect(authCallbackUrl("/start/password/")).toBe(
      `${window.location.origin}/start/password/`,
    );
  });

  it("does not depend on the current path", () => {
    window.history.replaceState({}, "", "/projects/");

    expect(authCallbackUrl()).toBe(`${window.location.origin}/login/`);
  });
});
