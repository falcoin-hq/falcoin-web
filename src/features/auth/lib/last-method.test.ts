import { afterEach, describe, expect, it, vi } from "vitest";

import {
  readLastAuthMethod,
  writeLastAuthMethod,
} from "@/features/auth/lib/last-method";

afterEach(() => vi.restoreAllMocks());

describe("the last sign-in method", () => {
  it("is remembered on this device", () => {
    expect(readLastAuthMethod()).toBeNull();
    writeLastAuthMethod("web3");
    expect(readLastAuthMethod()).toBe("web3");
  });

  it("knows a passkey, which signs in without being a way to sign up", () => {
    writeLastAuthMethod("passkey");
    expect(readLastAuthMethod()).toBe("passkey");
  });

  it("reads as none when it is no longer offered", () => {
    window.localStorage.setItem("app.last_auth_method", "apple");
    expect(readLastAuthMethod()).toBeNull();
  });

  it("reads as none when storage is refused", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readLastAuthMethod()).toBeNull();
    expect(() => writeLastAuthMethod("email")).not.toThrow();
  });
});
