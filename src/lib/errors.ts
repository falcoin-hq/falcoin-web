/*
 * Turns whatever Supabase threw into a message key a person can act on, keyed
 * on Postgres and GoTrue error codes and never on server text, which is in
 * English and names tables and constraints. The interface translates the key.
 */
import { z } from "zod";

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
