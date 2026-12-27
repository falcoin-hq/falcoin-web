"use client";

import * as React from "react";

import { isLocalEnvironment } from "@/lib/environment";

function subscribeToNothing(): () => void {
  return () => undefined;
}

function isNeverLocalOnTheServer(): boolean {
  return false;
}

export function LocalEnvironmentOutline(): React.JSX.Element | null {
  const isLocal = React.useSyncExternalStore(
    subscribeToNothing,
    isLocalEnvironment,
    isNeverLocalOnTheServer,
  );

  if (!isLocal) return null;

  return (
    <div
      aria-hidden
      data-testid="local-environment-outline"
      className="pointer-events-none fixed inset-0 z-[100] shadow-[inset_0_0_0_5px_var(--color-orange-500)]"
    />
  );
}
