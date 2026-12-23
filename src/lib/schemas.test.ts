import { describe, expect, it } from "vitest";

import {
  accountSchema,
  addressSchema,
  emptyToNull,
  holdingSchema,
  parseAmount,
  transactionSchema,
  profileSchema,
  resetPasswordSchema,
  usernameSchema,
  type AccountFormValues,
  type HoldingFormValues,
  type TransactionFormValues,
} from "@/lib/schemas";

function issueFor(
  result: {
    success: boolean;
    error?: { issues: readonly { path: PropertyKey[]; message: string }[] };
  },
  field: string,
) {
  return result.error?.issues.find((issue) => issue.path[0] === field)?.message;
}

describe("emptyToNull", () => {
  it("turns blank form values into NULL", () => {
    expect(emptyToNull("")).toBeNull();
    expect(emptyToNull("   ")).toBeNull();
    expect(emptyToNull(null)).toBeNull();
    expect(emptyToNull(undefined)).toBeNull();
  });

  it("trims what it keeps", () => {
    expect(emptyToNull("  hello  ")).toBe("hello");
  });
});

describe("usernameSchema", () => {
  it("accepts what the generator produces", () => {
    expect(usernameSchema.safeParse("WittyFalcon4821").success).toBe(true);
  });

  it("accepts letters, digits and underscore in any arrangement", () => {
    for (const username of ["ada", "ADA_99", "x_1", "a".repeat(30)]) {
      expect(usernameSchema.safeParse(username).success).toBe(true);
    }
  });

  it("refuses anything shorter than three characters", () => {
    expect(usernameSchema.safeParse("ab").success).toBe(false);
  });

  it("refuses anything longer than thirty", () => {
    expect(usernameSchema.safeParse("a".repeat(31)).success).toBe(false);
  });

  it("refuses the punctuation the database check would reject", () => {
    for (const username of [
      "ada lovelace",
      "ada-lovelace",
      "ada@example",
      "ada.",
    ]) {
      expect(usernameSchema.safeParse(username).success).toBe(false);
    }
  });
});

describe("resetPasswordSchema", () => {
  it("accepts two matching passwords", () => {
    expect(
      resetPasswordSchema.safeParse({
        password: "correct horse",
        confirmation: "correct horse",
      }).success,
    ).toBe(true);
  });

  it("reports the mismatch on the confirmation field", () => {
    const result = resetPasswordSchema.safeParse({
      password: "correct horse",
      confirmation: "correct hors",
    });
    expect(issueFor(result, "confirmation")).toBe("passwordsDiffer");
  });
});

describe("profileSchema", () => {
  it("accepts a profile with only a username", () => {
    expect(
      profileSchema.safeParse({ username: "WittyFalcon4821" }).success,
    ).toBe(true);
  });

  it("refuses a username the database would reject", () => {
    expect(profileSchema.safeParse({ username: "a b" }).success).toBe(false);
  });
});

describe("accountSchema", () => {
  const blank: AccountFormValues = {
    type: "bank",
    source: "manual",
    name: "Current account",
    exchange_code: "",
    network_code: "",
    address: "",
  };

  it("needs nothing but a name for a bank or an other account", () => {
    expect(accountSchema.safeParse(blank).success).toBe(true);
    expect(accountSchema.safeParse({ ...blank, type: "other" }).success).toBe(
      true,
    );
  });

  it("refuses an account without a name, whatever its type", () => {
    const result = accountSchema.safeParse({ ...blank, name: "   " });
    expect(issueFor(result, "name")).toBeDefined();
  });

  it("needs nothing more for a manual crypto account", () => {
    expect(accountSchema.safeParse({ ...blank, type: "crypto" }).success).toBe(
      true,
    );
  });

  it("asks an exchange account which exchange", () => {
    const result = accountSchema.safeParse({
      ...blank,
      type: "crypto",
      source: "exchange",
    });
    expect(issueFor(result, "exchange_code")).toBe("exchangeRequired");

    expect(
      accountSchema.safeParse({
        ...blank,
        type: "crypto",
        source: "exchange",
        exchange_code: "binance",
      }).success,
    ).toBe(true);
  });

  it("asks a wallet for a network, then an address that belongs to it", () => {
    const wallet = {
      ...blank,
      type: "crypto" as const,
      source: "onchain" as const,
    };

    expect(issueFor(accountSchema.safeParse(wallet), "network_code")).toBe(
      "networkRequired",
    );

    expect(
      issueFor(
        accountSchema.safeParse({ ...wallet, network_code: "ethereum" }),
        "address",
      ),
    ).toBe("walletAddressRequired");

    const wrongNetwork = accountSchema.safeParse({
      ...wallet,
      network_code: "bitcoin",
      address: "0x52908400098527886E0F7030069857D2E4169EE7",
    });
    expect(issueFor(wrongNetwork, "address")).toBe("addressInvalid");

    expect(
      accountSchema.safeParse({
        ...wallet,
        network_code: "ethereum",
        address: "0x52908400098527886E0F7030069857D2E4169EE7",
      }).success,
    ).toBe(true);
  });

  it("ignores the source of an account that is not crypto", () => {
    expect(
      accountSchema.safeParse({ ...blank, type: "bank", source: "exchange" })
        .success,
    ).toBe(true);
  });
});

describe("holdingSchema", () => {
  const decimalsOf = (id: string) => ({ "1": 2, "31": 8 })[id] ?? 2;
  const fiat = holdingSchema({ requiresName: false, decimalsOf });
  const other = holdingSchema({ requiresName: true, decimalsOf });
  const blank: HoldingFormValues = {
    name: "",
    currency_id: "1",
    amount: "",
    is_liquid: true,
  };

  it("accepts an amount typed with a comma and spaces", () => {
    expect(fiat.safeParse({ ...blank, amount: "1 234,56" }).success).toBe(true);
  });

  it("holds each currency to its own decimals", () => {
    expect(
      issueFor(fiat.safeParse({ ...blank, amount: "1.123" }), "amount"),
    ).toMatch(/^amountDecimals:2$/);
    expect(
      fiat.safeParse({ ...blank, currency_id: "31", amount: "0.00031234" })
        .success,
    ).toBe(true);
  });

  it("holds a currency without decimals to whole amounts", () => {
    const whole = holdingSchema({ requiresName: false, decimalsOf: () => 0 });
    expect(whole.safeParse({ ...blank, amount: "12" }).success).toBe(true);
    expect(
      issueFor(whole.safeParse({ ...blank, amount: "1.5" }), "amount"),
    ).toBe("amountWhole");
  });

  it("asks for the currency before judging the amount", () => {
    const result = fiat.safeParse({ ...blank, currency_id: "", amount: "x" });
    expect(issueFor(result, "currency_id")).toBe("currencyRequired");
    expect(issueFor(result, "amount")).toBeUndefined();
  });

  it("refuses a negative or missing amount", () => {
    expect(
      issueFor(fiat.safeParse({ ...blank, amount: "-5" }), "amount"),
    ).toBeDefined();
    expect(issueFor(fiat.safeParse(blank), "amount")).toBe("amountRequired");
  });

  it("asks what an asset is on an other account, and only there", () => {
    expect(issueFor(other.safeParse({ ...blank, amount: "10" }), "name")).toBe(
      "assetNameRequired",
    );
    expect(
      other.safeParse({ ...blank, amount: "10", name: "Property fund" })
        .success,
    ).toBe(true);
    expect(fiat.safeParse({ ...blank, amount: "10" }).success).toBe(true);
  });
});

describe("transactionSchema", () => {
  const blank: TransactionFormValues = {
    account_id: "account-1",
    type_code: "uncategorized",
    occurred_at: "2026-09-26T12:00",
    sent_amount: "",
    sent_currency_id: "",
    received_amount: "",
    received_currency_id: "",
    fee_amount: "",
    fee_currency_id: "",
    counterparty_account_id: "",
    note: "",
  };

  it("needs something sent or received", () => {
    expect(
      issueFor(transactionSchema.safeParse(blank), "received_amount"),
    ).toMatch(/^amountSideRequired$/);
    expect(
      transactionSchema.safeParse({
        ...blank,
        received_amount: "0.5",
        received_currency_id: "BTC",
      }).success,
    ).toBe(true);
  });

  it("asks for the currency of an amount", () => {
    const result = transactionSchema.safeParse({ ...blank, sent_amount: "10" });
    expect(issueFor(result, "sent_currency_id")).toBe("currencyRequired");
  });

  it("refuses an amount that is not a number", () => {
    const result = transactionSchema.safeParse({
      ...blank,
      received_amount: "a lot",
      received_currency_id: "31",
    });
    expect(issueFor(result, "received_amount")).toMatch(/^amountDecimals:18$/);
  });

  it("refuses a transfer to the account it is recorded on", () => {
    const result = transactionSchema.safeParse({
      ...blank,
      received_amount: "1",
      received_currency_id: "BTC",
      counterparty_account_id: "account-1",
    });
    expect(issueFor(result, "counterparty_account_id")).toMatch(
      /^counterpartySame$/,
    );
  });
});

describe("addressSchema", () => {
  it("checks the address against the network chosen", () => {
    const result = addressSchema.safeParse({
      account_id: "account-1",
      network_code: "xrpl",
      address: "0x52908400098527886E0F7030069857D2E4169EE7",
      label: "",
    });
    expect(issueFor(result, "address")).toBe("addressInvalid");
  });
});

describe("addressSchema on a valid address", () => {
  it("accepts an address that belongs to its network", () => {
    expect(
      addressSchema.safeParse({
        account_id: "account-1",
        network_code: "ethereum",
        address: "0x52908400098527886E0F7030069857D2E4169EE7",
        label: "",
      }).success,
    ).toBe(true);
  });
});

describe("parseAmount", () => {
  it("reads a comma or a point as the decimal separator, and ignores spaces", () => {
    expect(parseAmount("1 234,56")).toBe(1234.56);
    expect(parseAmount("1234.5")).toBe(1234.5);
    expect(parseAmount("0")).toBe(0);
  });
});
