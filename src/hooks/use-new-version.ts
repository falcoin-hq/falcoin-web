/*
 * True once /version.json reports a buildId other than the one first seen.
 * The build writes that file with a fresh id, and a static export has no
 * server to force a reload, so an open tab polls it. A failed check never
 * turns the banner on, and nothing is polled in development, where the file
 * does not exist.
 */
"use client";

import * as React from "react";

import { z } from "@/lib/zod";

const DEFAULT_POLL_MS = 10 * 60_000;

const versionSchema = z.object({ buildId: z.string() });

async function fetchBuildId(): Promise<string | null> {
  try {
    const response = await fetch("/version.json", { cache: "no-store" });
    if (!response.ok) return null;
    const version = versionSchema.safeParse(await response.json());
    return version.success ? version.data.buildId : null;
  } catch {
    return null;
  }
}

export function useNewVersion(pollMs = DEFAULT_POLL_MS): boolean {
  const baseline = React.useRef<string | null>(null);
  const [isAvailable, setIsAvailable] = React.useState(false);

  const check = React.useCallback(async () => {
    const buildId = await fetchBuildId();
    if (!buildId) return;

    if (!baseline.current) {
      baseline.current = buildId;
    } else if (buildId !== baseline.current) {
      setIsAvailable(true);
    }
  }, []);

  React.useEffect(() => {
    if (process.env.NODE_ENV === "development") return;

    void check();

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void check();
    }, pollMs);

    function handleVisibilityChange(): void {
      if (document.visibilityState === "visible") void check();
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [check, pollMs]);

  return isAvailable;
}
