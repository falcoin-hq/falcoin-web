"use client";

import { useLocale } from "next-intl";
import * as React from "react";

import { formatDateTime } from "@/lib/format";

export type Formatters = {
  dateTime: (value: string | null | undefined) => string;
};

export function useFormat(): Formatters {
  const locale = useLocale();

  return React.useMemo(
    () => ({
      dateTime: (value: string | null | undefined) =>
        formatDateTime(value, locale),
    }),
    [locale],
  );
}
