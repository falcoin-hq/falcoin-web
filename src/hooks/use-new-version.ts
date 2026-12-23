/*
 * True once /version.json reports a buildId other than the one first seen.
 * The build writes that file with a fresh id, and a static export has no
 * server to force a reload, so an open tab polls it. A failed check never
 * turns the banner on, and nothing is polled in development, where the file
 * does not exist.
 */
"use client";

import * as React from "react";

const DEFAULT_POLL_MS = 10 * 60_000;

type VersionPayload = { buildId: string };

async function fetchBuildId(): Promise<string | null> {
  try {
    const response = await fetch("/version.json", { cache: "no-store" });
    if (!response.ok) return null;
    const payload = (await response.json()) as VersionPayload;
    return typeof payload.buildId === "string" ? payload.buildId : null;
  } catch {
    return null;
  }
}

export function useNewVersion(pollMs = DEFAULT_POLL_MS): boolean {
  const baseline = React.useRef<string | null>(null);
  const [available, setAvailable] = React.useState(false);

  const check = React.useCallback(async () => {
    const buildId = await fetchBuildId();
    if (!buildId) return;

    if (!baseline.current) {
      baseline.current = buildId;
    } else if (buildId !== baseline.current) {
      setAvailable(true);
    }
  }, []);

  React.useEffect(() => {
    if (process.env.NODE_ENV === "development") return;

    void check();

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void check();
    }, pollMs);

    function onVisible() {
      if (document.visibilityState === "visible") void check();
    }
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check, pollMs]);

  return available;
}
