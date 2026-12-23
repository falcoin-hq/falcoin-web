import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AccountPage from "@/app/(app)/(signed-in)/accounts/view/page";
import type { Account } from "@/lib/queries";
import {
  BITCOIN,
  CATALOG,
  EUR,
  account,
  address,
  byKey,
  holding,
  quote,
} from "@/test/fixtures";
import { router } from "@/test/navigation";
import { renderWithAuth } from "@/test/render";
import { hasStep, queriesOn, respond } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);
vi.mock(
  "next/navigation",
  async () => (await import("@/test/navigation")).navigationModule,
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

const bank = account({
  id: "bank",
  name: "Current account",
  holdings: [
    holding({ id: "eur", account_id: "bank", amount: 1200 }),
    holding({
      id: "fund",
      account_id: "bank",
      name: "Term deposit",
      amount: 300,
      is_liquid: false,
    }),
  ],
});

const wallet = account({
  id: "wallet",
  name: "Ledger",
  type: "crypto",
  source: "onchain",
  network_code: "ethereum",
  holdings: [
    holding({
      id: "eth",
      account_id: "wallet",
      currency: byKey("ethereum"),
      currency_id: 32,
      amount: 3,
    }),
  ],
  addresses: [
    address({ account_id: "wallet", label: "Main" }),
    address({
      id: "address-2",
      account_id: "wallet",
      address: "0x1111111111111111111111111111111111111111",
    }),
  ],
});

let shown: Account | null = bank;

function visit(id: string) {
  window.history.replaceState(null, "", `/accounts/view?id=${id}`);
}

beforeEach(() => {
  shown = bank;
  visit("bank");
  respond("accounts", (query) =>
    hasStep(query, "delete")
      ? { data: null, error: null }
      : { data: shown, error: null },
  );
  respond("holdings", { data: null, error: null });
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

describe("the account page", () => {
  it("shows the account, its value and what it holds", async () => {
    renderWithAuth(<AccountPage />);

    expect(
      await screen.findByRole("heading", { name: "Current account" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Bank")).toBeInTheDocument();
    expect(hasStep(queriesOn("accounts")[0], "eq")).toEqual([
      "eq",
      "id",
      "bank",
    ]);

    const row = screen.getByRole("row", { name: /Term deposit/ });
    expect(within(row).getByText("Non-liquid")).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /^€/ })).toHaveTextContent("Liquid");
    await waitFor(() =>
      expect(screen.getByText("Account value").parentElement).toHaveTextContent(
        /1[\s,.]?500[.,]00/,
      ),
    );
    expect(
      screen.getByRole("link", { name: "See its transactions" }),
    ).toHaveAttribute("href", "/transactions?account=bank");
    expect(screen.queryByText("Addresses")).not.toBeInTheDocument();
  });

  it("adds an asset to an account filled by hand", async () => {
    renderWithAuth(<AccountPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Add asset" }),
    );

    await userEvent.type(await screen.findByLabelText("Balance"), "50");
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Add asset",
      }),
    );

    await waitFor(() =>
      expect(
        queriesOn("holdings").some((query) => hasStep(query, "insert")),
      ).toBe(true),
    );
    await waitFor(() =>
      expect(
        queriesOn("accounts").filter((query) => hasStep(query, "select")),
      ).toHaveLength(2),
    );
  });

  it("edits and deletes an asset", async () => {
    renderWithAuth(<AccountPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Edit Term deposit" }),
    );
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Save",
      }),
    );
    await waitFor(() =>
      expect(
        queriesOn("holdings").some((query) => hasStep(query, "update")),
      ).toBe(true),
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Delete Term deposit" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete" }),
    );

    await waitFor(() => expect(success).toHaveBeenCalledWith("Asset deleted"));
  });

  it("reports an asset that could not be deleted", async () => {
    respond("holdings", { data: null, error: new Error("refused") });
    renderWithAuth(<AccountPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete Term deposit" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete" }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("deleteAsset", expect.any(Error)),
    );
  });

  it("renames the account and reloads it", async () => {
    renderWithAuth(<AccountPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Rename" }),
    );
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Save",
      }),
    );

    await waitFor(() =>
      expect(
        queriesOn("accounts").filter((query) => hasStep(query, "select")),
      ).toHaveLength(2),
    );
  });

  it("deletes the account and goes back to the list", async () => {
    renderWithAuth(<AccountPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete Current account" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete" }),
    );

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/accounts/"));
    expect(success).toHaveBeenCalledWith("Current account deleted");
  });

  it("reports an account that could not be deleted", async () => {
    respond("accounts", (query) =>
      hasStep(query, "delete")
        ? { data: null, error: new Error("refused") }
        : { data: shown, error: null },
    );
    renderWithAuth(<AccountPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete Current account" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete" }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "deleteAccount",
        expect.any(Error),
      ),
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it("shows a synchronised wallet's addresses, and nothing to edit", async () => {
    shown = wallet;
    visit("wallet");
    renderWithAuth(<AccountPage />);

    expect(
      await screen.findByRole("heading", { name: "Ledger" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Crypto · On-chain wallet · Ethereum · 0x5290…9ee7"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Synchronised from its source/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add asset" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Edit / }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Main")).toBeInTheDocument();
    expect(screen.getByText("ethereum")).toBeInTheDocument();
    expect(
      screen.getByText(/1 without a rate, not counted/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "See its transactions" }),
    ).toHaveAttribute("href", "/transactions?account=wallet");

    await userEvent.click(screen.getByRole("button", { name: "Add address" }));
    await screen.findByRole("dialog");
    await userEvent.type(
      screen.getByLabelText("Address"),
      "0x2222222222222222222222222222222222222222",
    );
    respond("addresses", { data: null, error: null });
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Add address",
      }),
    );

    await waitFor(() =>
      expect(
        queriesOn("accounts").filter((query) => hasStep(query, "select")),
      ).toHaveLength(2),
    );
  });

  it("says a synchronised account has nothing yet, and invites a first address", async () => {
    shown = { ...wallet, holdings: [], addresses: [] };
    visit("wallet");
    renderWithAuth(<AccountPage />);

    expect(
      await screen.findByText("Nothing synchronised yet."),
    ).toBeInTheDocument();
    expect(screen.getByText(/No address yet/)).toBeInTheDocument();
  });

  it("invites a first asset in an empty account", async () => {
    shown = { ...bank, holdings: [] };
    renderWithAuth(<AccountPage />);

    expect(
      await screen.findByText(
        "Nothing in this account yet. Add its first asset.",
      ),
    ).toBeInTheDocument();
  });

  it("offers neither asset nor address before the catalog arrives", async () => {
    shown = wallet;
    visit("wallet");
    respond("networks", { data: null, error: new Error("refused") });
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderWithAuth(<AccountPage />);

    expect(
      await screen.findByRole("heading", { name: "Ledger" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add address" }),
    ).not.toBeInTheDocument();
  });

  it("says when the account does not exist or is not the visitor's", async () => {
    shown = null;
    renderWithAuth(<AccountPage />);

    expect(
      await screen.findByRole("heading", { name: "Account not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("It may have been deleted, or it is not yours to see."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Accounts" }).getAttribute("href"),
    ).toMatch(/^\/accounts\/?$/);
  });

  it("says why the account could not be read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    respond("accounts", { data: null, error: { code: "42501" } });
    renderWithAuth(<AccountPage />);

    expect(
      await screen.findByText("Your account does not allow this action."),
    ).toBeInTheDocument();
  });

  it("looks nothing up without an id", async () => {
    visit("");
    renderWithAuth(<AccountPage />);

    expect(
      await screen.findByRole("heading", { name: "Account not found" }),
    ).toBeInTheDocument();
    expect(queriesOn("accounts")).toHaveLength(0);
  });

  it("shows an empty title while the account is read", () => {
    respond("accounts", () => new Promise(() => {}) as never);
    renderWithAuth(<AccountPage />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("");
  });

  it("renders nothing without a signed-in user", () => {
    const { container } = renderWithAuth(<AccountPage />, {
      user: null,
      session: null,
    });
    expect(container).toBeEmptyDOMElement();
  });
});
