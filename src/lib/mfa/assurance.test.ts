import { beforeEach, describe, expect, it, vi } from "vitest";

import { isSecondFactorRequired } from "@/lib/mfa/assurance";
import { mfa, resetMfa } from "@/test/mfa";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/mfa")).mfaSupabaseModule,
);

beforeEach(resetMfa);

describe("isSecondFactorRequired", () => {
  it("is true when the account asks for more than the session has", async () => {
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValueOnce({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });

    await expect(isSecondFactorRequired()).resolves.toBe(true);
  });

  it("is false for an account without a factor, or one already answered", async () => {
    await expect(isSecondFactorRequired()).resolves.toBe(false);

    mfa.getAuthenticatorAssuranceLevel.mockResolvedValueOnce({
      data: { currentLevel: "aal2", nextLevel: "aal2" },
      error: null,
    });
    await expect(isSecondFactorRequired()).resolves.toBe(false);
  });

  it("passes on a failure to read the level", async () => {
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValueOnce({
      data: { currentLevel: null, nextLevel: null },
      error: new Error("bad token"),
    });

    await expect(isSecondFactorRequired()).rejects.toThrow("bad token");
  });
});
