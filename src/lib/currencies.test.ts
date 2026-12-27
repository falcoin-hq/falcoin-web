import { describe, expect, it } from "vitest";

import { currencyLabel } from "@/lib/currencies";

describe("currencyLabel", () => {
  it("leads fiat with its code", () => {
    expect(
      currencyLabel({ key: "EUR", kind: "fiat", symbol: "€", name: "Euro" }),
    ).toBe("EUR — Euro");
  });

  it("leads a crypto with its ticker and gives its rank", () => {
    expect(
      currencyLabel({
        key: "gensyn",
        kind: "crypto",
        symbol: "AI",
        name: "Gensyn",
        cmc_rank: 596,
      }),
    ).toBe("AI — Gensyn (#596)");
  });

  it("leaves the rank out when there is none", () => {
    expect(
      currencyLabel({
        key: "BTC",
        kind: "crypto",
        symbol: "BTC",
        name: "Bitcoin",
        cmc_rank: null,
      }),
    ).toBe("BTC — Bitcoin");
  });
});
