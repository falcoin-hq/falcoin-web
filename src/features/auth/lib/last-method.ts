/*
 * Remembers on this device which sign-in method was used last, so the login
 * screen can point it out. A passkey signs in to an existing account but
 * creates none, so it is a sign-in method without being one of the ways in
 * of the sign-up funnel. A method that is no longer offered reads as none.
 */
import { AUTH_METHODS } from "@/lib/auth-methods";
import { readStoredValue, storeValue } from "@/lib/browser-storage";
import { z } from "@/lib/zod";

const STORAGE_KEY = "app.last_auth_method";

const signInMethodSchema = z.enum([...AUTH_METHODS, "passkey"]);

export type SignInMethod = z.infer<typeof signInMethodSchema>;

export function readLastAuthMethod(): SignInMethod | null {
  const parsed = signInMethodSchema.safeParse(readStoredValue(STORAGE_KEY));
  return parsed.success ? parsed.data : null;
}

export function writeLastAuthMethod(method: SignInMethod): void {
  storeValue(STORAGE_KEY, method);
}
