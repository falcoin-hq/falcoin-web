/*
 * A refused sign-in comes back as parameters on the URL, in the query string
 * or the fragment, and supabase-js swallows it on startup. This module takes a
 * snapshot of the URL when it is evaluated, before the client exists, so the
 * refusal and the recovery flow can still be read afterwards.
 */
export type AuthCallbackError = {
  code: string | null;
  description: string | null;
};

const ERROR_KEYS = ["error", "error_code", "error_description"];

let captured: AuthCallbackError | null = null;
let callbackType: string | null = null;

function capture(): void {
  if (typeof window === "undefined") return;

  const query = new URLSearchParams(window.location.search);
  const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));

  callbackType = query.get("type") ?? fragment.get("type");

  const code =
    query.get("error_code") ??
    fragment.get("error_code") ??
    query.get("error") ??
    fragment.get("error");
  const description =
    query.get("error_description") ?? fragment.get("error_description");

  if (!code && !description) return;

  captured = { code, description };

  for (const key of ERROR_KEYS) {
    query.delete(key);
    fragment.delete(key);
  }

  const search = query.toString();
  const hash = fragment.toString();

  window.history.replaceState(
    {},
    "",
    `${window.location.pathname}${search ? `?${search}` : ""}${hash ? `#${hash}` : ""}`,
  );
}

capture();

export function getAuthCallbackError(): AuthCallbackError | null {
  return captured;
}

export function isPasswordRecoveryCallback(): boolean {
  return callbackType === "recovery";
}
