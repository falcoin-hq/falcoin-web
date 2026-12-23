"use client";

import * as React from "react";
import { useLocale } from "next-intl";

import { formatMoney, type CurrencyLike } from "@/lib/accounts";
import { formatDate, formatDateTime } from "@/lib/format";

export function useFormat() {
  const locale = useLocale();

  return React.useMemo(
    () => ({
      date: (value: string | null | undefined) => formatDate(value, locale),
      dateTime: (value: string | null | undefined) =>
        formatDateTime(value, locale),
      money: (
        amount: number | string | null | undefined,
        currency: CurrencyLike | string | null | undefined,
      ) => formatMoney(amount, currency, locale),
    }),
    [locale],
  );
}
