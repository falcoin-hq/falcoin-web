"use client";

import * as React from "react";
import { useLocale } from "next-intl";

import { formatDateTime } from "@/lib/format";

export function useFormat() {
  const locale = useLocale();

  return React.useMemo(
    () => ({
      dateTime: (value: string | null | undefined) =>
        formatDateTime(value, locale),
    }),
    [locale],
  );
}
