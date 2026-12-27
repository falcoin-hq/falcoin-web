"use client";

import { useTranslations } from "next-intl";
import * as React from "react";

import { describeError } from "@/lib/errors";

export function useErrorMessage(): (error: unknown) => string {
  const t = useTranslations("errors");

  return React.useCallback(
    (error: unknown) => {
      const { key, code } = describeError(error);
      return t(key, { code: code ?? "" });
    },
    [t],
  );
}
