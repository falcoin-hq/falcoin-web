/*
 * One query-string parameter, read and written as an external store rather
 * than through useSearchParams, which would force a static page out of
 * prerendering. Writes use replaceState so switching values adds nothing to
 * the back stack, and popstate keeps the back button working.
 */
"use client";

import * as React from "react";

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("popstate", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

function emit(): void {
  for (const listener of listeners) listener();
}

export function useUrlParam(
  parameter: string,
): [string, (next: string) => void] {
  const getSnapshot = React.useCallback(
    () => new URLSearchParams(window.location.search).get(parameter) ?? "",
    [parameter],
  );

  const getServerSnapshot = React.useCallback(() => "", []);

  const value = React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const set = React.useCallback(
    (next: string) => {
      const url = new URL(window.location.href);
      if (next === "") url.searchParams.delete(parameter);
      else url.searchParams.set(parameter, next);
      window.history.replaceState(null, "", url);

      emit();
    },
    [parameter],
  );

  return [value, set];
}
