import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import TransactionsPage from "@/app/(app)/(signed-in)/transactions/page";
import type { TransactionRow } from "@/lib/queries";
import {
  BITCOIN,
  CATALOG,
  EUR,
  account,
  quote,
  transaction,
} from "@/test/fixtures";
import { renderWithAuth } from "@/test/render";
import { hasStep, queriesOn, respond } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

const toastError = vi.fn();
const success = vi.fn();
vi.mock("@/i18n/use-error-messages", async (original) => ({
  ...(await original<typeof import("@/i18n/use-error-messages")>()),
  useToastError: () => toastError,
}));
vi.mock("sonner", () => ({
  toast: { success: (...a: unknown[]) => success(...a) },
}));

const paper = {
  id: "paper",
  name: "Paper wallet",
  type: "crypto",
  source: "manual",
};

const ROWS: TransactionRow[] = [
  transaction({
    id: "t-exchange",
    occurred_at: "2026-03-01T10:00:00Z",
    note: "Monthly buy",
  }),
  transaction({
    id: "t-paper",
    account_id: "paper",
    account: paper,
    type_code: "self_transfer",
    occurred_at: "2026-04-01T10:00:00Z",
    received_amount: null,
    received_currency_id: null,
    received_currency: null,
    sent_amount: 0.1,
    sent_currency_id: BITCOIN.id,
    sent_currency: BITCOIN,
    fee_amount: 0.0001,
    fee_currency_id: BITCOIN.id,
    fee_currency: BITCOIN,
    counterparty_account_id: "account-1",
  }),
  transaction({
    id: "t-orphan",
    account_id: "paper",
    account: paper,
    type_code: "airdrop",
    occurred_at: "2026-02-01T10:00:00Z",
    counterparty_account_id: "gone",
  }),
];

let rows = ROWS;

beforeEach(() => {
  rows = ROWS;
  window.history.replaceState(null, "", "/transactions");
  respond("transactions", (query) =>
    hasStep(query, "delete")
      ? { data: null, error: null }
      : { data: rows, error: null },
  );
  respond("accounts", {
    data: [
      account({
        id: "account-1",
        name: "Binance",
        type: "crypto",
        source: "exchange",
      }),
      account({
        id: "paper",
        name: "Paper wallet",
        type: "crypto",
        source: "manual",
      }),
    ],
    error: null,
  });
  respond("currencies", { data: CATALOG.currencies, error: null });
  respond("exchanges", { data: CATALOG.exchanges, error: null });
  respond("networks", { data: CATALOG.networks, error: null });
  respond("transaction_types", { data: CATALOG.transactionTypes, error: null });
  respond("currency_quotes", {
    data: [quote(EUR, 1), quote(BITCOIN, 2000)],
    error: null,
  });
});

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

const bodyRows = () => screen.getAllByRole("row").slice(1);

async function ready() {
  await screen.findByText("Monthly buy");
  await waitFor(() =>
    expect(screen.getAllByText("Own transfer").length).toBeGreaterThan(0),
  );
}

describe("the transactions page", () => {
  it("lists the owner's transactions, newest first, valued today", async () => {
    renderWithAuth(<TransactionsPage />);
    await ready();

    expect(bodyRows()).toHaveLength(3);
    expect(bodyRows()[0]).toHaveTextContent("Own transfer");
    expect(bodyRows()[0]).toHaveTextContent("↔ Binance");
    expect(bodyRows()[1]).toHaveTextContent("Uncategorized");
    expect(bodyRows()[2]).toHaveTextContent("Airdrop");
    expect(bodyRows()[2]).not.toHaveTextContent("↔");
    expect(hasStep(queriesOn("transactions")[0], "eq")).toEqual([
      "eq",
      "user_id",
      "user-1",
    ]);
    expect(screen.getByText(/converted at today’s rates/)).toBeInTheDocument();
  });

  it("filters by the account in the URL", async () => {
    window.history.replaceState(null, "", "/transactions?account=paper");
    renderWithAuth(<TransactionsPage />);

    await waitFor(() =>
      expect(screen.getAllByText("Own transfer").length).toBeGreaterThan(0),
    );
    expect(bodyRows()).toHaveLength(2);
    expect(screen.queryByText("Monthly buy")).not.toBeInTheDocument();
  });

  it("filters by account and category from the selects", async () => {
    renderWithAuth(<TransactionsPage />);
    await ready();
    const [accountFilter, typeFilter] = screen.getAllByRole("combobox");

    await userEvent.click(accountFilter);
    await userEvent.click(
      await screen.findByRole("option", { name: "Paper wallet" }),
    );
    expect(window.location.search).toBe("?account=paper");
    expect(bodyRows()).toHaveLength(2);

    await userEvent.click(typeFilter);
    await userEvent.click(
      await screen.findByRole("option", { name: "Own transfer" }),
    );
    expect(bodyRows()).toHaveLength(1);

    await userEvent.click(typeFilter);
    await userEvent.click(
      await screen.findByRole("option", { name: "Uncategorized" }),
    );
    expect(
      screen.getByText("No result for these filters."),
    ).toBeInTheDocument();
  });

  it("searches and sorts", async () => {
    renderWithAuth(<TransactionsPage />);
    await ready();

    await userEvent.click(screen.getByRole("button", { name: "Account" }));
    expect(bodyRows()[0]).toHaveTextContent("Binance");

    await userEvent.click(screen.getByRole("button", { name: "Category" }));
    expect(bodyRows()[0]).toHaveTextContent("Airdrop");

    await userEvent.type(screen.getByRole("searchbox"), "monthly");
    expect(bodyRows()).toHaveLength(1);
  });

  it("invites a first transaction when there is none", async () => {
    rows = [];
    renderWithAuth(<TransactionsPage />);

    expect(
      await screen.findByText(/No transaction yet. Add one by hand/),
    ).toBeInTheDocument();
  });

  it("only recategorises a synchronised transaction, and edits or deletes the rest", async () => {
    renderWithAuth(<TransactionsPage />);
    await ready();

    const synced = bodyRows()[1];
    expect(
      within(synced).getByRole("button", { name: "Recategorise" }),
    ).toBeInTheDocument();
    expect(
      within(synced).queryByRole("button", { name: "Delete this transaction" }),
    ).toBeNull();

    const typed = bodyRows()[0];
    await userEvent.click(
      within(typed).getByRole("button", { name: "Delete this transaction" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete" }),
    );
    await waitFor(() =>
      expect(success).toHaveBeenCalledWith("Transaction deleted"),
    );
  });

  it("reloads after a transaction is saved", async () => {
    respond("transactions", (query) =>
      hasStep(query, "update") || hasStep(query, "delete")
        ? { data: null, error: null }
        : { data: rows, error: null },
    );
    renderWithAuth(<TransactionsPage />);
    await ready();

    await userEvent.click(
      within(bodyRows()[1]).getByRole("button", { name: "Recategorise" }),
    );
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Save",
      }),
    );

    await waitFor(() =>
      expect(
        queriesOn("transactions").filter((query) => hasStep(query, "select")),
      ).toHaveLength(2),
    );
  });

  it("reports a transaction that could not be deleted", async () => {
    respond("transactions", (query) =>
      hasStep(query, "delete")
        ? { data: null, error: new Error("refused") }
        : { data: rows, error: null },
    );
    renderWithAuth(<TransactionsPage />);
    await ready();

    await userEvent.click(
      within(bodyRows()[0]).getByRole("button", {
        name: "Delete this transaction",
      }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete" }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "deleteTransaction",
        expect.any(Error),
      ),
    );
  });

  it("names a category in the reader's language even before the catalog arrives", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    respond("networks", { data: null, error: new Error("refused") });
    renderWithAuth(<TransactionsPage />);

    expect(await screen.findByText("Own transfer")).toBeInTheDocument();
  });

  it("renders nothing without a signed-in user", () => {
    const { container } = renderWithAuth(<TransactionsPage />, {
      user: null,
      session: null,
    });
    expect(container).toBeEmptyDOMElement();
  });
});
