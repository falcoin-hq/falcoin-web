/*
 * Remembers on this device which sign-in method was used last, so the login
 * screen can point it out. A method that is no longer offered reads as none.
 */
import { isAuthMethod, type AuthMethod } from "@/lib/auth/providers";

const STORAGE_KEY = "app.last_auth_method";

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readLastAuthMethod(): AuthMethod | null {
  const stored = storage()?.getItem(STORAGE_KEY) ?? null;
  return isAuthMethod(stored) ? stored : null;
}

export function writeLastAuthMethod(method: AuthMethod): void {
  storage()?.setItem(STORAGE_KEY, method);
}
