import { describe, expect, it } from "vitest";

import {
  baseCurrencyChoices,
  currencyLabel,
  matchesCurrency,
} from "@/features/settings/lib/currencies";
import { CURRENCIES, currency } from "@/test/fixtures";

describe("currencyLabel", () => {
  it("leads fiat with its code", () => {
    expect(
      currencyLabel(
        currency({
          id: 1,
          key: "EUR",
          kind: "fiat",
          symbol: "€",
          name: "Euro",
        }),
      ),
    ).toBe("EUR — Euro");
  });

  it("leads a crypto with its ticker and gives its rank", () => {
    expect(
      currencyLabel(
        currency({
          id: 9,
          key: "gensyn",
          kind: "crypto",
          symbol: "AI",
          name: "Gensyn",
          cmc_rank: 596,
        }),
      ),
    ).toBe("AI — Gensyn (#596)");
  });

  it("leaves the rank out when there is none", () => {
    expect(
      currencyLabel(
        currency({ id: 3, key: "BTC", kind: "crypto", name: "Bitcoin" }),
      ),
    ).toBe("BTC — Bitcoin");
  });
});

describe("matchesCurrency", () => {
  const euro = currency({
    id: 1,
    key: "EUR",
    kind: "fiat",
    symbol: "€",
    name: "Euro",
  });

  it("matches the code, the symbol or the name, in any case", () => {
    expect(matchesCurrency(euro, "eur")).toBe(true);
    expect(matchesCurrency(euro, "€")).toBe(true);
    expect(matchesCurrency(euro, " EURO ")).toBe(true);
    expect(matchesCurrency(euro, "dollar")).toBe(false);
  });

  it("matches everything on an empty query", () => {
    expect(matchesCurrency(euro, "  ")).toBe(true);
  });
});

describe("baseCurrencyChoices", () => {
  const kuna = currency({
    id: 40,
    key: "HRK",
    kind: "fiat",
    delisted_at: "2023-01-01T00:00:00Z",
  });

  it("offers the fiat currencies still published", () => {
    expect(
      baseCurrencyChoices([...CURRENCIES, kuna], 1).map((entry) => entry.key),
    ).toEqual(["EUR", "USD"]);
  });

  it("keeps a delisted currency for whoever already has it", () => {
    expect(
      baseCurrencyChoices([...CURRENCIES, kuna], 40).map((entry) => entry.key),
    ).toEqual(["EUR", "USD", "HRK"]);
  });
});
