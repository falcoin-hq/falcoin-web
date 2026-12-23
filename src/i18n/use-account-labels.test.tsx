import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useAccountLabels } from "@/i18n/use-account-labels";
import { useTransactionTypeLabel } from "@/i18n/use-transaction-type-label";
import { IntlWrapper, frMessage } from "@/test/intl";

describe("useAccountLabels", () => {
  it("names a type and the source of a crypto account", () => {
    const { result } = renderHook(() => useAccountLabels());

    expect(result.current.ofAccount({ type: "bank", source: null })).toBe(
      "Bank",
    );
    expect(
      result.current.ofAccount({ type: "crypto", source: "onchain" }),
    ).toBe("Crypto · On-chain wallet");
    expect(result.current.typeHint("other")).toMatch(/valued in fiat/);
    expect(result.current.sourceHint("manual")).toMatch(/Not synchronised/);
  });

  it("keeps a type or source it does not know as it is", () => {
    const { result } = renderHook(() => useAccountLabels());

    expect(result.current.ofAccount({ type: "pension", source: null })).toBe(
      "pension",
    );
    expect(
      result.current.ofAccount({ type: "crypto", source: "airdrop" }),
    ).toBe("Crypto · airdrop");
  });

  it("speaks the active language", () => {
    const { result } = renderHook(() => useAccountLabels(), {
      wrapper: ({ children }) => (
        <IntlWrapper locale="fr">{children}</IntlWrapper>
      ),
    });

    expect(result.current.ofAccount({ type: "bank", source: null })).toBe(
      frMessage("accounts.types.bank.label"),
    );
  });
});

describe("useTransactionTypeLabel", () => {
  it("translates a known category and keeps the database label otherwise", () => {
    const { result } = renderHook(() => useTransactionTypeLabel(), {
      wrapper: ({ children }) => (
        <IntlWrapper locale="fr">{children}</IntlWrapper>
      ),
    });

    expect(result.current("airdrop", "Airdrop")).toBe("Airdrop");
    expect(result.current("self_transfer", "Own transfer")).toBe(
      frMessage("transactionTypes.self_transfer"),
    );
    expect(result.current("brand_new", "Brand new")).toBe("Brand new");
  });
});
