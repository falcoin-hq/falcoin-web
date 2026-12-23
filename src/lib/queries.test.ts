import { describe, expect, it, vi } from "vitest";

import {
  fetchAccount,
  fetchAccountCatalog,
  fetchAccounts,
  fetchAddresses,
  fetchQuotes,
  fetchTransactions,
} from "@/lib/queries";
import { CATALOG, account } from "@/test/fixtures";
import { hasStep, queriesOn, respond } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

const refused = { data: null, error: new Error("refused") };

describe("the owner-scoped list loaders", () => {
  const loaders = [
    ["accounts", fetchAccounts],
    ["addresses", fetchAddresses],
    ["transactions", fetchTransactions],
  ] as const;

  for (const [table, load] of loaders) {
    it(`narrows ${table} to the owner asked for`, async () => {
      respond(table, { data: [account()], error: null });

      await expect(load("user-1")).resolves.toHaveLength(1);
      expect(hasStep(queriesOn(table)[0], "eq")).toEqual([
        "eq",
        "user_id",
        "user-1",
      ]);
    });

    it(`answers an empty list when ${table} come back as null`, async () => {
      respond(table, { data: null, error: null });
      await expect(load("user-1")).resolves.toEqual([]);
    });

    it(`throws what the database refused for ${table}`, async () => {
      respond(table, refused);
      await expect(load("user-1")).rejects.toThrow("refused");
    });
  }
});

describe("fetchAccount", () => {
  it("reads one account by id", async () => {
    respond("accounts", { data: account(), error: null });

    await expect(fetchAccount("account-1")).resolves.toMatchObject({
      id: "account-1",
    });
    const [query] = queriesOn("accounts");
    expect(hasStep(query, "eq")).toEqual(["eq", "id", "account-1"]);
    expect(hasStep(query, "maybeSingle")).toBeDefined();
  });

  it("throws what the database refused", async () => {
    respond("accounts", refused);
    await expect(fetchAccount("account-1")).rejects.toThrow("refused");
  });
});

describe("fetchQuotes", () => {
  it("pages past the row limit until a short page comes back", async () => {
    const full = Array.from({ length: 1000 }, (_, index) => ({ index }));
    respond("currency_quotes", (query) => {
      const [, from] = hasStep(query, "range") ?? [];
      return { data: from === 0 ? full : [{ index: 1000 }], error: null };
    });

    await expect(fetchQuotes()).resolves.toHaveLength(1001);
    expect(
      queriesOn("currency_quotes").map((query) => hasStep(query, "range")),
    ).toEqual([
      ["range", 0, 999],
      ["range", 1000, 1999],
    ]);
  });

  it("stops at a page that comes back empty-handed", async () => {
    respond("currency_quotes", { data: null, error: null });
    await expect(fetchQuotes()).resolves.toEqual([]);
  });

  it("throws what the database refused", async () => {
    respond("currency_quotes", refused);
    await expect(fetchQuotes()).rejects.toThrow("refused");
  });
});

describe("fetchAccountCatalog", () => {
  it("gathers the four reference lists", async () => {
    respond("currencies", { data: CATALOG.currencies, error: null });
    respond("exchanges", { data: CATALOG.exchanges, error: null });
    respond("networks", { data: CATALOG.networks, error: null });
    respond("transaction_types", {
      data: CATALOG.transactionTypes,
      error: null,
    });

    await expect(fetchAccountCatalog()).resolves.toEqual(CATALOG);
  });

  it("reads a missing list as an empty one", async () => {
    await expect(fetchAccountCatalog()).resolves.toEqual({
      currencies: [],
      exchanges: [],
      networks: [],
      transactionTypes: [],
    });
  });

  it("fails as a whole when any list is refused", async () => {
    respond("networks", refused);
    await expect(fetchAccountCatalog()).rejects.toThrow("refused");
  });
});
