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
  ])("maps %s to the %s message", (code, key) => {
    expect(describeError({ code, message: "server words" })).toEqual({
      key,
      code,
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
    expect(
      describeError({
        code: "23505",
        message:
          'duplicate key value violates unique constraint "addresses_account_id_network_code_address_key"',
      }).key,
    ).toBe("addressAlreadyOnAccount");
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
