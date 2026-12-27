import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  authenticateWithSecurityKey,
  canUseSecurityKeys,
  registerSecurityKey,
} from "@/lib/mfa/webauthn";
import { calls, factors, mfa, resetMfa } from "@/test/mfa";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/mfa")).mfaSupabaseModule,
);

beforeEach(resetMfa);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("canUseSecurityKeys", () => {
  it("is true only in a browser that speaks WebAuthn", () => {
    expect(canUseSecurityKeys()).toBe(false);

    vi.stubGlobal("PublicKeyCredential", class {});
    expect(canUseSecurityKeys()).toBe(true);
  });
});

describe("registerSecurityKey", () => {
  it("sweeps an abandoned enrolment, then registers the key under its name", async () => {
    factors.push({
      id: "litter",
      factor_type: "webauthn",
      status: "unverified",
    });

    await registerSecurityKey(" YubiKey ");

    expect(calls.unenroll).toEqual(["litter"]);
    expect(mfa.webauthn.register).toHaveBeenCalledWith({
      friendlyName: "YubiKey",
      webauthn: {},
    });
  });

  it("passes on a refused registration", async () => {
    mfa.webauthn.register.mockResolvedValueOnce({
      data: null,
      error: new Error("ceremony aborted"),
    });

    await expect(registerSecurityKey("YubiKey")).rejects.toThrow(
      "ceremony aborted",
    );
  });
});

describe("authenticateWithSecurityKey", () => {
  it("answers the challenge of the key asked for", async () => {
    await authenticateWithSecurityKey("key");

    expect(mfa.webauthn.authenticate).toHaveBeenCalledWith({
      factorId: "key",
      webauthn: {},
    });
  });

  it("passes on a key that did not answer", async () => {
    mfa.webauthn.authenticate.mockResolvedValueOnce({
      data: null,
      error: new Error("not allowed"),
    });

    await expect(authenticateWithSecurityKey("key")).rejects.toThrow(
      "not allowed",
    );
  });
});
