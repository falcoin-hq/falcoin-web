import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  AccountsTable,
  accountSearchableValues,
  accountSorters,
  accountSource,
  holdingsSummary,
} from "@/components/entities/accounts-table";
import { ratesFrom } from "@/lib/valuation";
import {
  BITCOIN,
  CATALOG,
  EUR,
  account,
  address,
  byKey,
  holding,
} from "@/test/fixtures";

const RATES = ratesFrom([
  { currency_id: EUR.id, usd_value: 1 },
  { currency_id: BITCOIN.id, usd_value: 1000 },
]);

const wallet = account({
  id: "wallet",
  name: "Ledger",
  type: "crypto",
  source: "onchain",
  network_code: "ethereum",
  addresses: [
    address({ address: "0x52908400098527886e0f7030069857d2e4169ee7" }),
  ],
});

describe("accountSource", () => {
  it("names the exchange from the catalog, or by its code until it loads", () => {
    const exchange = account({
      type: "crypto",
      source: "exchange",
      exchange_code: "binance",
    });
    expect(accountSource(exchange, CATALOG)).toBe(
      CATALOG.exchanges.find((entry) => entry.code === "binance")?.name,
    );
    expect(accountSource(exchange, null)).toBe("binance");
  });

  it("names the network and the shortened address of a wallet", () => {
    expect(accountSource(wallet, CATALOG)).toBe("Ethereum · 0x5290…9ee7");
    expect(accountSource({ ...wallet, addresses: [] }, null)).toBe("ethereum");
  });

  it("has nothing to say about a bank account", () => {
    expect(accountSource(account(), CATALOG)).toBeNull();
    expect(
      accountSource(account({ type: "crypto", source: "exchange" }), CATALOG),
    ).toBeNull();
  });
});

describe("holdingsSummary", () => {
  it("lists up to three distinct assets, and counts the rest", () => {
    const many = account({
      holdings: [
        holding({ id: "1", name: "Rent deposit" }),
        holding({ id: "2" }),
        holding({ id: "3" }),
        holding({ id: "4", currency: BITCOIN, currency_id: BITCOIN.id }),
        holding({ id: "5", currency: byKey("USD"), currency_id: 2 }),
        holding({ id: "6", currency: byKey("ethereum"), currency_id: 32 }),
      ],
    });
    expect(holdingsSummary(many)).toBe("Rent deposit, EUR, bitcoin +2");
    expect(holdingsSummary(account({ holdings: [holding()] }))).toBe("EUR");
  });
});

describe("sorting and searching accounts", () => {
  it("sorts by name, type, value and date", () => {
    const typeLabel = (row: { type: string; source: string | null }) =>
      [row.type, row.source].filter(Boolean).join(" · ");
    const sorters = accountSorters(EUR.id, RATES, typeLabel);
    const rich = account({
      holdings: [holding({ amount: 250 })],
      created_at: "2026-01-01T00:00:00Z",
    });

    expect(sorters.name(rich)).toBe("Current account");
    expect(sorters.type(wallet)).toBe("crypto · onchain");
    expect(sorters.value(rich)).toBe(250);
    expect(sorters.created_at(rich)).toBe("2026-01-01T00:00:00Z");
  });

  it("searches the name, the type, the assets and the addresses", () => {
    const values = accountSearchableValues(
      {
        ...wallet,
        holdings: [holding({ name: "Staked", currency: BITCOIN })],
      },
      () => "Crypto · On-chain wallet",
    );
    expect(values).toEqual(
      expect.arrayContaining([
        "Ledger",
        "Crypto · On-chain wallet",
        "ethereum",
        "Staked",
        "bitcoin",
        "BTC",
        "Bitcoin",
        "0x52908400098527886e0f7030069857d2e4169ee7",
      ]),
    );
  });
});

describe("the accounts table", () => {
  function renderTable(rows: ReturnType<typeof account>[]) {
    return render(
      <AccountsTable
        rows={rows}
        loading={false}
        error={null}
        emptyMessage="No account yet."
        sort={{ key: "created_at", direction: "asc" }}
        onToggleSort={vi.fn()}
        catalog={CATALOG}
        base={EUR.id}
        baseCurrency={EUR}
        rates={RATES}
        renderActions={(row) => (
          <button type="button">Act on {row.name}</button>
        )}
      />,
    );
  }

  it("says so when there is nothing to list", () => {
    renderTable([]);
    expect(screen.getByText("No account yet.")).toBeInTheDocument();
  });

  it("links each account to its page, with its value and its actions", () => {
    renderTable([
      account({
        holdings: [
          holding({ id: "a", amount: 100 }),
          holding({ id: "b", amount: 50, is_liquid: false }),
        ],
      }),
    ]);

    const row = screen.getByRole("row", { name: /Current account/ });
    expect(
      within(row).getByRole("link", { name: "Current account" }),
    ).toHaveAttribute("href", "/accounts/view?id=account-1");
    expect(row).toHaveTextContent(/150[.,]00/);
    expect(row).toHaveTextContent(/100[.,]00.*liquid/);
    expect(
      within(row).getByRole("button", { name: "Act on Current account" }),
    ).toBeInTheDocument();
  });

  it("calls an all-liquid account so, and counts what has no rate", () => {
    renderTable([
      account({
        holdings: [
          holding({ id: "a", amount: 10 }),
          holding({
            id: "b",
            currency: byKey("ethereum"),
            currency_id: 32,
          }),
        ],
      }),
    ]);

    expect(screen.getByText(/All liquid · 1 without rate/)).toBeInTheDocument();
  });

  it("tells an empty manual account from a synchronised one not synced yet", () => {
    renderTable([account(), wallet]);

    expect(screen.getByText("Empty")).toBeInTheDocument();
    expect(screen.getByText("Not synced yet")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
    expect(screen.getByText("Ethereum · 0x5290…9ee7")).toHaveAttribute(
      "title",
      "0x52908400098527886e0f7030069857d2e4169ee7",
    );
  });
});
