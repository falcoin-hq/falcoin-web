export type CurrencyLike = { key: string; kind: string; symbol: string };

export function currencyLabel(
  currency: CurrencyLike & { name: string; cmc_rank?: number | null },
): string {
  const base = `${currency.symbol === currency.key || currency.kind === "fiat" ? currency.key : currency.symbol} — ${currency.name}`;
  return currency.kind === "crypto" && currency.cmc_rank
    ? `${base} (#${currency.cmc_rank})`
    : base;
}
