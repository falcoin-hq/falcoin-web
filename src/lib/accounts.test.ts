import { describe, expect, it } from "vitest";

import {
  currencyLabel,
  currencyKindFor,
  formatMoney,
  isAccountType,
  isCryptoSource,
  isManualAccount,
  isValidAddress,
  normalizeAddress,
  shortenAddress,
} from "@/lib/accounts";

const ETH = "0x52908400098527886E0F7030069857D2E4169EE7";
const BTC_LEGACY = "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa";
const BTC_BECH32 = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";
const XRP = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";

describe("isValidAddress", () => {
  it("accepts an address in the shape of its network", () => {
    expect(isValidAddress("ethereum", ETH)).toBe(true);
    expect(isValidAddress("bitcoin", BTC_LEGACY)).toBe(true);
    expect(isValidAddress("bitcoin", BTC_BECH32)).toBe(true);
    expect(isValidAddress("xrpl", XRP)).toBe(true);
  });

  it("accepts a checksummed or uppercase bech32 address, since it is lowered first", () => {
    expect(isValidAddress("bitcoin", BTC_BECH32.toUpperCase())).toBe(true);
    expect(isValidAddress("ethereum", `  ${ETH}  `)).toBe(true);
  });

  it("refuses an address pasted on the wrong network", () => {
    expect(isValidAddress("bitcoin", ETH)).toBe(false);
    expect(isValidAddress("ethereum", XRP)).toBe(false);
    expect(isValidAddress("xrpl", BTC_LEGACY)).toBe(false);
  });

  it("refuses a truncated address, and a network it does not know", () => {
    expect(isValidAddress("ethereum", ETH.slice(0, 20))).toBe(false);
    expect(isValidAddress("ethereum", "")).toBe(false);
    expect(isValidAddress("solana", ETH)).toBe(false);
  });

  it("refuses base58 characters that do not exist", () => {
    expect(isValidAddress("xrpl", "r0b9CJAWyB4rj91VRWn96DkukG4bwdtyTh")).toBe(
      false,
    );
  });
});

describe("normalizeAddress", () => {
  it("lowers Ethereum and bech32, whose case carries no meaning", () => {
    expect(normalizeAddress("ethereum", ETH)).toBe(ETH.toLowerCase());
    expect(normalizeAddress("bitcoin", BTC_BECH32.toUpperCase())).toBe(
      BTC_BECH32,
    );
  });

  it("leaves base58 alone, where case is part of the address", () => {
    expect(normalizeAddress("bitcoin", ` ${BTC_LEGACY} `)).toBe(BTC_LEGACY);
    expect(normalizeAddress("xrpl", XRP)).toBe(XRP);
  });
});

describe("shortenAddress", () => {
  it("keeps the start and the end", () => {
    expect(shortenAddress(ETH.toLowerCase())).toBe("0x5290…9ee7");
  });

  it("leaves a short value untouched", () => {
    expect(shortenAddress("rShort")).toBe("rShort");
  });
});

describe("formatMoney", () => {
  it("writes amounts the way the reader's language does", () => {
    expect(formatMoney(1234.5, "EUR", "fr-FR")).toMatch(/1\s?234,50\s?€/);
    expect(formatMoney(1234.5, "EUR", "en-GB")).toMatch(/€1,234\.50/);
  });

  it("formats a fiat amount in its currency", () => {
    expect(formatMoney(1234.5, "EUR", "en-GB")).toMatch(/1.?234[.,]50/);
    expect(formatMoney("99.9", "USD", "en-GB")).toMatch(/99[.,]90/);
  });

  it("prints a crypto amount as a quantity, keeping its small decimals", () => {
    expect(formatMoney(0.00031, "BTC", "en-GB")).toMatch(/0[.,]00031 BTC$/);
  });

  it("prints a bare number when the currency is not known yet", () => {
    expect(formatMoney(0.5, null, "en-GB")).toBe(
      new Intl.NumberFormat(undefined, { maximumFractionDigits: 8 }).format(
        0.5,
      ),
    );
  });

  it("reads a currency code given as a string, fiat or not", () => {
    expect(formatMoney("12.5", "EUR", "en-GB")).toMatch(/12[.,]50/);
    expect(formatMoney(2, "BTC", "en-GB")).toMatch(/^2 BTC$/);
  });

  it("prints a dash for a missing or unreadable amount", () => {
    expect(formatMoney(null, "EUR", "en-GB")).toBe("—");
    expect(formatMoney("", "EUR", "en-GB")).toBe("—");
    expect(formatMoney("abc", "EUR", "en-GB")).toBe("—");
  });
});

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

describe("account types", () => {
  it("recognises the types and sources, and nothing else", () => {
    expect(isAccountType("other")).toBe(true);
    expect(isAccountType("savings")).toBe(false);
    expect(isCryptoSource("exchange")).toBe(true);
    expect(isCryptoSource("bank")).toBe(false);
  });

  it("treats only exchange and on-chain crypto accounts as synchronised", () => {
    expect(isManualAccount({ type: "bank", source: null })).toBe(true);
    expect(isManualAccount({ type: "other", source: null })).toBe(true);
    expect(isManualAccount({ type: "crypto", source: "manual" })).toBe(true);
    expect(isManualAccount({ type: "crypto", source: "exchange" })).toBe(false);
    expect(isManualAccount({ type: "crypto", source: "onchain" })).toBe(false);
  });

  it("gives crypto accounts crypto currencies, and everyone else fiat", () => {
    expect(currencyKindFor("crypto")).toBe("crypto");
    expect(currencyKindFor("bank")).toBe("fiat");
    expect(currencyKindFor("other")).toBe("fiat");
  });
});
