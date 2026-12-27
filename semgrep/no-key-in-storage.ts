declare function storeValue(name: string, value: string): void;

const LOCALE_STORAGE_KEY = "app.locale";

export function save(masterKey: string, locale: string, token: string): void {
  // ruleid: no-key-in-storage
  localStorage.setItem("vault", masterKey);
  // ruleid: no-key-in-storage
  window.localStorage.setItem("vault.key", token);
  // ruleid: no-key-in-storage
  sessionStorage.setItem("a", JSON.stringify(masterKey));
  // ruleid: no-key-in-storage
  storeValue("app.secret", token);
  // ruleid: no-key-in-storage
  localStorage.passphrase = token;
  // ok: no-key-in-storage
  storeValue(LOCALE_STORAGE_KEY, locale);
  // ok: no-key-in-storage
  window.localStorage.setItem("app.locale", locale);
}
