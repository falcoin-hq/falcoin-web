"use client";

import { useErrorMessage } from "@/i18n/use-error-messages";

export function ErrorBanner({ error }: { error: unknown }) {
  const describe = useErrorMessage();

  if (!error) return null;

  return (
    <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
      {describe(error)}
    </p>
  );
}
