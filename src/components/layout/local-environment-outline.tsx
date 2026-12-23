"use client";

import * as React from "react";

import { isLocalEnvironment } from "@/lib/environment";

const subscribeToNothing = () => () => {};

export function LocalEnvironmentOutline() {
  const local = React.useSyncExternalStore(
    subscribeToNothing,
    isLocalEnvironment,
    () => false,
  );

  if (!local) return null;

  return (
    <div
      aria-hidden
      data-testid="local-environment-outline"
      className="pointer-events-none fixed inset-0 z-[100] shadow-[inset_0_0_0_5px_var(--color-orange-500)]"
    />
  );
}
