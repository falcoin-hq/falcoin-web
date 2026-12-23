export type Rates = ReadonlyMap<number, number>;

export function ratesFrom(
  rows: readonly { currency_id: number; usd_value: number }[],
): Rates {
  return new Map(
    rows
      .filter((row) => Number.isFinite(row.usd_value) && row.usd_value > 0)
      .map((row) => [row.currency_id, row.usd_value]),
  );
}

export function convert(
  amount: number,
  from: number,
  to: number,
  rates: Rates,
): number | null {
  if (!Number.isFinite(amount)) return null;
  if (from === to) return amount;

  const fromUsd = rates.get(from);
  const toUsd = rates.get(to);
  if (!fromUsd || !toUsd) return null;

  return (amount * fromUsd) / toUsd;
}

export type Split = { total: number; liquid: number; nonLiquid: number };

const emptySplit = (): Split => ({ total: 0, liquid: 0, nonLiquid: 0 });

export type HoldingLike = {
  id: string;
  account_id: string;
  currency_id: number;
  amount: number;
  is_liquid: boolean;
};

export type Valuation = Split & {
  byType: { bank: Split; crypto: Split; other: Split };
  unpriced: HoldingLike[];
};

export function valueHoldings(
  holdings: readonly HoldingLike[],
  typeOf: (accountId: string) => string | undefined,
  base: number,
  rates: Rates,
): Valuation {
  const result: Valuation = {
    ...emptySplit(),
    byType: { bank: emptySplit(), crypto: emptySplit(), other: emptySplit() },
    unpriced: [],
  };

  for (const holding of holdings) {
    const value = convert(holding.amount, holding.currency_id, base, rates);

    if (value === null) {
      result.unpriced.push(holding);
      continue;
    }

    const type = typeOf(holding.account_id);
    const splits: Split[] = [result];
    if (type === "bank" || type === "crypto" || type === "other") {
      splits.push(result.byType[type]);
    }

    for (const split of splits) {
      split.total += value;
      if (holding.is_liquid) split.liquid += value;
      else split.nonLiquid += value;
    }
  }

  return result;
}
