import { describe, expect, it } from "vitest";

import { describeError } from "@/lib/errors";

describe("describeError", () => {
  it.each([
    ["42501", "forbidden"],
    ["23503", "stillReferenced"],
    ["23514", "notAllowed"],
    ["PGRST301", "sessionExpired"],
    ["invalid_credentials", "invalidCredentials"],
    ["email_not_confirmed", "emailNotConfirmed"],
    ["user_banned", "userBanned"],
    ["email_exists", "emailExists"],
    ["user_already_exists", "emailExists"],
    ["weak_password", "weakPassword"],
    ["over_email_send_rate_limit", "tooManyEmails"],
    ["over_request_rate_limit", "tooManyRequests"],
    ["web3_signature_invalid", "walletRefused"],
    ["mfa_verification_failed", "codeRefused"],
    ["request.methodNotAllowed", "requestRefused"],
    ["request.malformedBody", "requestRefused"],
    ["request.invalidParameters", "requestRefused"],
    ["auth.missingAuthorization", "sessionExpired"],
    ["auth.invalidSession", "sessionExpired"],
    ["users.notFound", "accountNotFound"],
    ["users.usernameMismatch", "usernameMismatch"],
    ["users.superadminProtected", "accountProtected"],
    ["server.notConfigured", "serviceNotConfigured"],
    ["server.failed", "serviceFailed"],
    ["mfa_factor_name_conflict", "factorNameTaken"],
    ["too_many_enrolled_mfa_factors", "tooManyFactors"],
    ["mfa_challenge_expired", "challengeExpired"],
    ["insufficient_aal", "secondFactorFirst"],
    ["passkey_disabled", "passkeysUnavailable"],
    ["too_many_passkeys", "tooManyPasskeys"],
    ["webauthn_credential_not_found", "passkeyUnknown"],
    ["webauthn_challenge_not_found", "challengeExpired"],
    ["webauthn_challenge_expired", "challengeExpired"],
    ["webauthn_verification_failed", "passkeyRefused"],
    ["webauthn_credential_exists", "passkeyAlreadyAdded"],
    ["ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED", "passkeyAlreadyAdded"],
    ["ERROR_INVALID_DOMAIN", "passkeyWrongAddress"],
    ["ERROR_INVALID_RP_ID", "passkeyWrongAddress"],
    ["ERROR_CEREMONY_ABORTED", "passkeyFailed"],
    ["ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY", "passkeyFailed"],
    ["ERROR_AUTHENTICATOR_GENERAL_ERROR", "passkeyFailed"],
  ])("maps %s to the %s message", (code, key) => {
    expect(describeError({ code, message: "server words" })).toEqual({
      key,
      code,
    });
  });

  it("keeps the code of a function refusal it does not know, for support", () => {
    expect(describeError({ code: "users.somethingNew" })).toEqual({
      key: "unknownCode",
      code: "users.somethingNew",
    });
    expect(describeError({ code: "http.502" })).toEqual({
      key: "unknownCode",
      code: "http.502",
    });
  });

  it("names the field behind a duplicate username or address", () => {
    expect(
      describeError({
        code: "23505",
        message:
          'duplicate key value violates unique constraint "profiles_username_unique_idx"',
      }).key,
    ).toBe("usernameTaken");
  });

  it("keeps the general wording for any other duplicate", () => {
    expect(
      describeError({ code: "23505", message: 'unique constraint "x_pkey"' })
        .key,
    ).toBe("duplicate");
    expect(describeError({ code: "23505" }).key).toBe("duplicate");
  });

  it("hands back an unknown code for support, and never the server's text", () => {
    expect(
      describeError({ code: "XX000", message: "relation leaked" }),
    ).toEqual({ key: "unknownCode", code: "XX000" });
  });

  it("recognises a rate limit and a network failure without a code", () => {
    expect(describeError({ status: 429 }).key).toBe("tooManyRequests");
    expect(describeError(new TypeError("Failed to fetch")).key).toBe("network");
  });

  it("falls back on a generic message for anything else", () => {
    for (const error of [null, undefined, "text", new Error("boom"), {}]) {
      expect(describeError(error)).toEqual({ key: "unexpected", code: null });
    }
  });
});
