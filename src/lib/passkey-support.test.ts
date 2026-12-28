import { afterEach, describe, expect, it, vi } from "vitest";

import {
  canUsePasskeys,
  isPasskeyPromptDismissed,
} from "@/lib/passkey-support";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("canUsePasskeys", () => {
  it("is true only on a page where the browser offers WebAuthn", () => {
    expect(canUsePasskeys()).toBe(false);

    vi.stubGlobal("PublicKeyCredential", class {});
    expect(canUsePasskeys()).toBe(true);
  });

  it("is false outside a browser", () => {
    vi.stubGlobal("window", undefined);
    expect(canUsePasskeys()).toBe(false);
  });
});

describe("isPasskeyPromptDismissed", () => {
  it("recognises a prompt the person closed or that another one replaced", () => {
    expect(
      isPasskeyPromptDismissed({
        name: "NotAllowedError",
        code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY",
      }),
    ).toBe(true);
    expect(isPasskeyPromptDismissed({ code: "ERROR_CEREMONY_ABORTED" })).toBe(
      true,
    );
  });

  it("leaves every other failure to be reported", () => {
    expect(
      isPasskeyPromptDismissed({ code: "webauthn_credential_not_found" }),
    ).toBe(false);
    expect(isPasskeyPromptDismissed(new TypeError("Failed to fetch"))).toBe(
      false,
    );
    expect(isPasskeyPromptDismissed(null)).toBe(false);
  });
});
