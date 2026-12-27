/*
 * A refused sign-in comes back as parameters on the URL, in the query string
 * or the fragment, and supabase-js swallows it on startup. This module takes a
 * snapshot of the URL when it is evaluated, before the client exists, so the
 * refusal and the recovery flow can still be read afterwards.
 */
import { z } from "@/lib/zod";

const callbackErrorSchema = z.object({
  code: z.string().nullable(),
  description: z.string().nullable(),
});

export type AuthCallbackError = z.infer<typeof callbackErrorSchema>;

type CallbackParameters = {
  query: URLSearchParams;
  fragment: URLSearchParams;
};

const ERROR_KEYS = ["error", "error_code", "error_description"] as const;

let captured: AuthCallbackError | null = null;
let callbackType: string | null = null;

function firstValueOf(
  parameters: CallbackParameters,
  names: readonly string[],
): string | null {
  for (const name of names) {
    const value = parameters.query.get(name) ?? parameters.fragment.get(name);
    if (value !== null) return value;
  }
  return null;
}

function readCallbackError(
  parameters: CallbackParameters,
): AuthCallbackError | null {
  const candidate = callbackErrorSchema.parse({
    code: firstValueOf(parameters, ["error_code", "error"]),
    description: firstValueOf(parameters, ["error_description"]),
  });
  return candidate.code || candidate.description ? candidate : null;
}

function urlWithoutErrorKeys(parameters: CallbackParameters): string {
  for (const key of ERROR_KEYS) {
    parameters.query.delete(key);
    parameters.fragment.delete(key);
  }

  const search = parameters.query.toString();
  const hash = parameters.fragment.toString();

  return `${window.location.pathname}${search ? `?${search}` : ""}${hash ? `#${hash}` : ""}`;
}

function capture(): void {
  if (typeof window === "undefined") return;

  const parameters = {
    query: new URLSearchParams(window.location.search),
    fragment: new URLSearchParams(window.location.hash.replace(/^#/, "")),
  };

  callbackType = firstValueOf(parameters, ["type"]);
  captured = readCallbackError(parameters);

  if (captured) {
    window.history.replaceState({}, "", urlWithoutErrorKeys(parameters));
  }
}

capture();

export function getAuthCallbackError(): AuthCallbackError | null {
  return captured;
}

export function isPasswordRecoveryCallback(): boolean {
  return callbackType === "recovery";
}
