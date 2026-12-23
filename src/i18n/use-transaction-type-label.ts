"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

export function useTransactionTypeLabel(): (
  code: string,
  fallback: string,
) => string {
  const t = useTranslations("transactionTypes");

  return React.useCallback(
    (code: string, fallback: string) =>
      t.has(code as never) ? t(code as never) : fallback,
    [t],
  );
}
