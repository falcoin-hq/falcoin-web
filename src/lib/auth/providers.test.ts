import { describe, expect, it } from "vitest";

import {
  AUTH_METHODS,
  isAuthMethod,
  RECOMMENDED_METHOD,
} from "@/lib/auth/providers";

describe("the sign-in methods", () => {
  it("offers Google, a wallet and email, and recommends Google", () => {
    expect([...AUTH_METHODS]).toEqual(["google", "web3", "email"]);
    expect(RECOMMENDED_METHOD).toBe("google");
  });

  it("recognises only those three", () => {
    expect(isAuthMethod("web3")).toBe(true);
    expect(isAuthMethod("apple")).toBe(false);
    expect(isAuthMethod(null)).toBe(false);
  });
});
