import { describe, expect, it } from "vitest";

import { convert, ratesFrom, valueHoldings } from "@/lib/valuation";

const USD = 2;
const EUR = 1;
const BTC = 31;
const XRP = 33;

const RATES = ratesFrom([
  { currency_id: USD, usd_value: 1 },
  { currency_id: EUR, usd_value: 1.25 },
  { currency_id: BTC, usd_value: 80_000 },
]);

const holding = (
  id: string,
  account_id: string,
  currency_id: number,
  amount: number,
  is_liquid = true,
) => ({ id, account_id, currency_id, amount, is_liquid });

describe("convert", () => {
  it("goes through the dollar both ways", () => {
    expect(convert(100, EUR, USD, RATES)).toBe(125);
    expect(convert(125, USD, EUR, RATES)).toBe(100);
    expect(convert(0.5, BTC, EUR, RATES)).toBe(32_000);
  });

  it("answers nothing for an amount that is not a number", () => {
    expect(convert(Number.NaN, 1, 1, new Map())).toBeNull();
  });

  it("needs no rate to stay in the same currency", () => {
    expect(convert(42, XRP, XRP, new Map())).toBe(42);
  });

  it("answers nothing, not zero, when a rate is missing", () => {
    expect(convert(1, XRP, EUR, RATES)).toBeNull();
    expect(convert(1, EUR, XRP, RATES)).toBeNull();
  });
});

describe("ratesFrom", () => {
  it("drops a rate that could not be divided by", () => {
    const rates = ratesFrom([
      { currency_id: EUR, usd_value: 0 },
      { currency_id: USD, usd_value: 1 },
    ]);
    expect(rates.has(EUR)).toBe(false);
    expect(rates.get(USD)).toBe(1);
  });
});

describe("valueHoldings", () => {
  const types: Record<string, string> = {
    bank: "bank",
    wallet: "crypto",
    other: "other",
  };
  const typeOf = (id: string) => types[id];

  it("adds everything up in the base currency, split by liquidity and type", () => {
    const valuation = valueHoldings(
      [
        holding("a", "bank", EUR, 1000),
        holding("b", "bank", USD, 125, false),
        holding("c", "wallet", BTC, 0.5),
        holding("d", "other", EUR, 10_000, false),
      ],
      typeOf,
      EUR,
      RATES,
    );

    expect(valuation.total).toBe(1000 + 100 + 32_000 + 10_000);
    expect(valuation.liquid).toBe(1000 + 32_000);
    expect(valuation.nonLiquid).toBe(100 + 10_000);
    expect(valuation.byType.bank).toEqual({
      total: 1100,
      liquid: 1000,
      nonLiquid: 100,
    });
    expect(valuation.byType.crypto).toEqual({
      total: 32_000,
      liquid: 32_000,
      nonLiquid: 0,
    });
    expect(valuation.byType.other).toEqual({
      total: 10_000,
      liquid: 0,
      nonLiquid: 10_000,
    });
    expect(valuation.unpriced).toEqual([]);
  });

  it("leaves an asset with no rate out of every figure, and says which", () => {
    const xrp = holding("x", "wallet", XRP, 1000);
    const valuation = valueHoldings(
      [holding("a", "bank", EUR, 50), xrp],
      typeOf,
      EUR,
      RATES,
    );

    expect(valuation.total).toBe(50);
    expect(valuation.byType.crypto.total).toBe(0);
    expect(valuation.unpriced).toEqual([xrp]);
  });

  it("counts an account of an unknown type in the total only", () => {
    const valuation = valueHoldings(
      [holding("a", "unknown", EUR, 40)],
      typeOf,
      EUR,
      RATES,
    );

    expect(valuation.total).toBe(40);
    expect(valuation.byType.bank.total).toBe(0);
    expect(valuation.byType.crypto.total).toBe(0);
    expect(valuation.byType.other.total).toBe(0);
  });

  it("is all zeros for nothing held", () => {
    const valuation = valueHoldings([], typeOf, EUR, RATES);
    expect(valuation.total).toBe(0);
    expect(valuation.byType.other).toEqual({
      total: 0,
      liquid: 0,
      nonLiquid: 0,
    });
  });
});
