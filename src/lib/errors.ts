/*
 * Turns whatever Supabase threw into a message key a person can act on, keyed
 * on the codes of Postgres, GoTrue and the Edge Functions and never on server
 * text, which is in English and names tables and constraints. The interface
 * translates the key; a code it does not know is shown as is, for support.
 */
import { z } from "@/lib/zod";

type ErrorKey =
  | "forbidden"
  | "duplicate"
  | "usernameTaken"
  | "stillReferenced"
  | "notAllowed"
  | "sessionExpired"
  | "invalidCredentials"
  | "emailNotConfirmed"
  | "userBanned"
  | "emailExists"
  | "weakPassword"
  | "tooManyEmails"
  | "tooManyRequests"
  | "walletRefused"
  | "codeRefused"
  | "requestRefused"
  | "accountNotFound"
  | "usernameMismatch"
  | "superadminProtected"
  | "serviceNotConfigured"
  | "serviceFailed"
  | "securityKeyCancelled"
  | "securityKeyAlreadyAdded"
  | "securityKeyWrongAddress"
  | "securityKeysUnavailable"
  | "factorNameTaken"
  | "tooManyFactors"
  | "challengeExpired"
  | "network"
  | "unknownCode"
  | "unexpected";

export type DescribedError = { key: ErrorKey; code: string | null };

const serverErrorSchema = z
  .object({
    code: z.string().optional().catch(undefined),
    message: z.string().optional().catch(undefined),
    status: z.number().optional().catch(undefined),
  })
  .catch({});

const KEY_OF_CODE: Partial<Record<string, ErrorKey>> = {
  "42501": "forbidden",
  "23503": "stillReferenced",
  "23514": "notAllowed",
  PGRST301: "sessionExpired",
  invalid_credentials: "invalidCredentials",
  email_not_confirmed: "emailNotConfirmed",
  user_banned: "userBanned",
  email_exists: "emailExists",
  user_already_exists: "emailExists",
  weak_password: "weakPassword",
  over_email_send_rate_limit: "tooManyEmails",
  over_request_rate_limit: "tooManyRequests",
  web3_signature_invalid: "walletRefused",
  mfa_verification_failed: "codeRefused",
  mfa_factor_name_conflict: "factorNameTaken",
  too_many_enrolled_mfa_factors: "tooManyFactors",
  mfa_challenge_expired: "challengeExpired",
  mfa_webauthn_enroll_not_enabled: "securityKeysUnavailable",
  mfa_webauthn_verify_not_enabled: "securityKeysUnavailable",
  ERROR_CEREMONY_ABORTED: "securityKeyCancelled",
  ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY: "securityKeyCancelled",
  ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED: "securityKeyAlreadyAdded",
  ERROR_INVALID_DOMAIN: "securityKeyWrongAddress",
  ERROR_INVALID_RP_ID: "securityKeyWrongAddress",
  "request.methodNotAllowed": "requestRefused",
  "request.malformedBody": "requestRefused",
  "request.invalidParameters": "requestRefused",
  "auth.missingAuthorization": "sessionExpired",
  "auth.invalidSession": "sessionExpired",
  "users.notFound": "accountNotFound",
  "users.usernameMismatch": "usernameMismatch",
  "users.superadminProtected": "superadminProtected",
  "server.notConfigured": "serviceNotConfigured",
  "server.failed": "serviceFailed",
};

const KEY_OF_DUPLICATE: Partial<Record<string, ErrorKey>> = {
  profiles_username_unique_idx: "usernameTaken",
};

function duplicateOf(message: string | undefined): ErrorKey {
  const constraint = message?.match(/unique constraint "([^"]+)"/)?.[1];
  return (constraint && KEY_OF_DUPLICATE[constraint]) || "duplicate";
}

function keyOfCode(code: string, message: string | undefined): ErrorKey {
  if (code === "23505") return duplicateOf(message);
  return KEY_OF_CODE[code] ?? "unknownCode";
}

export function describeError(error: unknown): DescribedError {
  const { code, message, status } = serverErrorSchema.parse(error);

  if (code) return { key: keyOfCode(code, message), code };
  if (status === 429) return { key: "tooManyRequests", code: null };
  if (error instanceof TypeError) return { key: "network", code: null };

  return { key: "unexpected", code: null };
}
