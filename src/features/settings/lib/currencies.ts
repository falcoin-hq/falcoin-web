/*
 * The currencies the base currency is picked from, as the app reads them,
 * and how the picker names and matches them.
 */
import { z } from "@/lib/zod";

export const CURRENCY_COLUMNS =
  "id, key, kind, symbol, name, cmc_rank, delisted_at";

export const currencyRowSchema = z.object({
  id: z.number(),
  key: z.string(),
  kind: z.string(),
  symbol: z.string(),
  name: z.string(),
  cmc_rank: z.number().nullable(),
  delisted_at: z.string().nullable(),
});

export type Currency = z.infer<typeof currencyRowSchema>;

export function currencyLabel(currency: Currency): string {
  const lead =
    currency.symbol === currency.key || currency.kind === "fiat"
      ? currency.key
      : currency.symbol;
  const base = `${lead} — ${currency.name}`;
  return currency.kind === "crypto" && currency.cmc_rank
    ? `${base} (#${currency.cmc_rank})`
    : base;
}

export function matchesCurrency(currency: Currency, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle === "") return true;

  return [currency.symbol, currency.name, currency.key].some((value) =>
    value.toLowerCase().includes(needle),
  );
}

export function baseCurrencyChoices(
  currencies: Currency[],
  baseCurrencyId: number,
): Currency[] {
  return currencies.filter(
    (currency) =>
      currency.kind === "fiat" &&
      (!currency.delisted_at || currency.id === baseCurrencyId),
  );
}
