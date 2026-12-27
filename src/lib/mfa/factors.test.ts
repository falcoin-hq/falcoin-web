import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  discardUnverifiedFactors,
  listVerifiedFactors,
  removeFactor,
} from "@/lib/mfa/factors";
import { calls, factors, mfa, resetMfa } from "@/test/mfa";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/mfa")).mfaSupabaseModule,
);

beforeEach(resetMfa);

describe("listVerifiedFactors", () => {
  it("keeps the verified factors of every type", async () => {
    factors.push(
      { id: "pending", factor_type: "totp", status: "unverified" },
      { id: "app", factor_type: "totp", status: "verified" },
      { id: "key", factor_type: "webauthn", status: "verified" },
    );

    const verified = await listVerifiedFactors();

    expect(verified.map((factor) => factor.id)).toEqual(["app", "key"]);
  });

  it("passes on a failure to list them", async () => {
    mfa.listFactors.mockResolvedValueOnce({
      data: null,
      error: new Error("offline"),
    });

    await expect(listVerifiedFactors()).rejects.toThrow("offline");
  });
});

describe("removeFactor", () => {
  it("unenrolls the factor asked for", async () => {
    await removeFactor("key");
    expect(calls.unenroll).toEqual(["key"]);
  });

  it("passes on a refusal", async () => {
    mfa.unenroll.mockResolvedValueOnce({
      data: null,
      error: new Error("aal2 required"),
    });

    await expect(removeFactor("key")).rejects.toThrow("aal2 required");
  });
});

describe("discardUnverifiedFactors", () => {
  it("removes only what an abandoned enrolment left behind", async () => {
    factors.push(
      { id: "litter", factor_type: "webauthn", status: "unverified" },
      { id: "app", factor_type: "totp", status: "verified" },
    );

    await discardUnverifiedFactors();

    expect(calls.unenroll).toEqual(["litter"]);
  });
});
