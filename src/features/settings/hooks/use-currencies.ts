"use client";

import type { Currency } from "@/features/settings/lib/currencies";
import { fetchCurrencies } from "@/features/settings/lib/queries";
import { type RecordResult, useRecord } from "@/hooks/use-record";

export function useCurrencies(): RecordResult<Currency[]> {
  return useRecord(fetchCurrencies);
}
