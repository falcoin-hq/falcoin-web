/*
 * Remembers on this device which sign-in method was used last, so the login
 * screen can point it out. A method that is no longer offered reads as none.
 */
import { type AuthMethod, isAuthMethod } from "@/lib/auth-methods";
import { readStoredValue, storeValue } from "@/lib/browser-storage";

const STORAGE_KEY = "app.last_auth_method";

export function readLastAuthMethod(): AuthMethod | null {
  const stored = readStoredValue(STORAGE_KEY);
  return isAuthMethod(stored) ? stored : null;
}

export function writeLastAuthMethod(method: AuthMethod): void {
  storeValue(STORAGE_KEY, method);
}
