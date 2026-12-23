/*
 * Today's value of every quoted currency and the base currency to convert
 * into. Only reads: rates are written on a schedule, never at a page's
 * request. Freshness is judged against the newest quote of the same kind,
 * since fiat and crypto are refreshed on different clocks.
 */
"use client";

import * as React from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { fetchQuotes, type CurrencyQuote } from "@/lib/queries";
import { ratesFrom, type Rates } from "@/lib/valuation";

export type QuotedCurrency = CurrencyQuote["currency"];

type RatesState = {
  rates: Rates;
  currencies: ReadonlyMap<number, QuotedCurrency>;
  refreshed: { fiat: Date | null; crypto: Date | null };
  quotedAt: ReadonlyMap<number, Date>;
  staleAfter: ReadonlyMap<number, Date>;
  loading: boolean;
  error: unknown;
};

type QuoteRow = {
  currency_id: number;
  fetched_at: string;
  currency: { kind: string };
};

export function newestByKind(rows: readonly QuoteRow[]): {
  fiat: Date | null;
  crypto: Date | null;
} {
  let fiat = -Infinity;
  let crypto = -Infinity;

  for (const row of rows) {
    const at = new Date(row.fetched_at).getTime();
    if (row.currency.kind === "fiat") fiat = Math.max(fiat, at);
    else crypto = Math.max(crypto, at);
  }

  return {
    fiat: Number.isFinite(fiat) ? new Date(fiat) : null,
    crypto: Number.isFinite(crypto) ? new Date(crypto) : null,
  };
}

export function staleAfterByCurrency(
  rows: readonly QuoteRow[],
): ReadonlyMap<number, Date> {
  const newest = newestByKind(rows);
  const result = new Map<number, Date>();

  for (const row of rows) {
    const reference =
      row.currency.kind === "fiat" ? newest.fiat : newest.crypto;
    if (reference) result.set(row.currency_id, reference);
  }

  return result;
}

export function useRates(): RatesState & {
  base: number;
  baseCurrency: QuotedCurrency | null;
} {
  const { profile } = useAuth();

  const [state, setState] = React.useState<RatesState>({
    rates: new Map(),
    currencies: new Map(),
    refreshed: { fiat: null, crypto: null },
    quotedAt: new Map(),
    staleAfter: new Map(),
    loading: true,
    error: null,
  });

  React.useEffect(() => {
    let active = true;

    fetchQuotes().then(
      (rows) => {
        if (!active) return;
        setState({
          rates: ratesFrom(rows),
          currencies: new Map(
            rows.map((row) => [row.currency_id, row.currency]),
          ),
          refreshed: newestByKind(rows),
          quotedAt: new Map(
            rows.map((row) => [row.currency_id, new Date(row.fetched_at)]),
          ),
          staleAfter: staleAfterByCurrency(rows),
          loading: false,
          error: null,
        });
      },
      (cause: unknown) => {
        console.error("[app] could not read the rates:", cause);
        if (active) {
          setState((current) => ({
            ...current,
            loading: false,
            error: cause,
          }));
        }
      },
    );

    return () => {
      active = false;
    };
  }, []);

  const base =
    profile?.base_currency_id ??
    [...state.currencies.values()].find((currency) => currency.key === "EUR")
      ?.id ??
    0;

  return {
    ...state,
    base,
    baseCurrency: state.currencies.get(base) ?? null,
  };
}
