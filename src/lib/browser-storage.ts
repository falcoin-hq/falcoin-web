/*
 * The browser's localStorage, which can be missing or refuse access in a
 * private window or a sandboxed frame: every call then reads as nothing
 * stored, and writes are dropped.
 */
function localStorageOrNull(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readStoredValue(key: string): string | null {
  return localStorageOrNull()?.getItem(key) ?? null;
}

export function storeValue(key: string, value: string): void {
  localStorageOrNull()?.setItem(key, value);
}
