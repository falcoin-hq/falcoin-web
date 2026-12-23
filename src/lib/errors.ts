/*
 * Turns whatever Supabase threw into a message key a person can act on, keyed
 * on Postgres and GoTrue error codes and never on server text, which is in
 * English and names tables and constraints. The interface translates the key.
 */
export type ErrorKey =
  | "forbidden"
  | "duplicate"
  | "usernameTaken"
  | "addressAlreadyOnAccount"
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
  | "network"
  | "unknownCode"
  | "unexpected";

export type DescribedError = { key: ErrorKey; code: string | null };

type MaybeServerError = {
  message?: unknown;
  code?: unknown;
  status?: unknown;
};

const KEY_OF_CODE: Record<string, ErrorKey> = {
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
};

const KEY_OF_DUPLICATE: Record<string, ErrorKey> = {
  profiles_username_unique_idx: "usernameTaken",
  addresses_account_id_network_code_address_key: "addressAlreadyOnAccount",
};

function duplicateOf(message: string | undefined): ErrorKey {
  const constraint = message?.match(/unique constraint "([^"]+)"/)?.[1];
  return (constraint && KEY_OF_DUPLICATE[constraint]) || "duplicate";
}

export function describeError(error: unknown): DescribedError {
  const candidate = (error ?? {}) as MaybeServerError;
  const code = typeof candidate.code === "string" ? candidate.code : null;
  const message =
    typeof candidate.message === "string" ? candidate.message : undefined;

  if (code === "23505") return { key: duplicateOf(message), code };
  if (code && KEY_OF_CODE[code]) return { key: KEY_OF_CODE[code], code };
  if (code) return { key: "unknownCode", code };
  if (candidate.status === 429) return { key: "tooManyRequests", code: null };
  if (error instanceof TypeError) return { key: "network", code: null };

  return { key: "unexpected", code: null };
}
