import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AccountsPage from "@/app/(app)/(signed-in)/accounts/page";
import {
  BITCOIN,
  CATALOG,
  EUR,
  account,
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

const savings = account({
  id: "savings",
  name: "Savings",
  holdings: [holding({ account_id: "savings", amount: 1000 })],
  created_at: "2026-01-01T00:00:00Z",
});
const ledger = account({
  id: "ledger",
  name: "Ledger",
  type: "crypto",
  source: "manual",
  holdings: [
    holding({
      id: "btc",
      account_id: "ledger",
      currency: BITCOIN,
      currency_id: BITCOIN.id,
      amount: 2,
    }),
  ],
  created_at: "2026-02-01T00:00:00Z",
});

let rows = [savings, ledger];

beforeEach(() => {
  rows = [savings, ledger];
  respond("accounts", (query) =>
    hasStep(query, "delete")
      ? { data: null, error: null }
      : { data: rows, error: null },
  );
  respond("currencies", { data: CATALOG.currencies, error: null });
  respond("exchanges", { data: CATALOG.exchanges, error: null });
  respond("networks", { data: CATALOG.networks, error: null });
  respond("transaction_types", { data: CATALOG.transactionTypes, error: null });
  respond("currency_quotes", {
    data: [quote(EUR, 1), quote(BITCOIN, 2000)],
    error: null,
  });
});

describe("the accounts page", () => {
  it("lists the owner's accounts and adds up what they hold", async () => {
    renderWithAuth(<AccountsPage />);

    expect(
      await screen.findByRole("link", { name: "Savings" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ledger" })).toBeInTheDocument();
    expect(hasStep(queriesOn("accounts")[0], "eq")).toEqual([
      "eq",
      "user_id",
      "user-1",
    ]);

    await waitFor(() =>
      expect(screen.getByText("Total wealth").parentElement).toHaveTextContent(
        /5[\s,.]?000[.,]00/,
      ),
    );
    expect(
      screen.getByText(/Converted: fiat at the ECB rates/),
    ).toBeInTheDocument();
  });

  it("searches the accounts", async () => {
    renderWithAuth(<AccountsPage />);
    await screen.findByRole("link", { name: "Savings" });

    await userEvent.type(screen.getByRole("searchbox"), "bitcoin");
    expect(
      screen.queryByRole("link", { name: "Savings" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ledger" })).toBeInTheDocument();

    await userEvent.clear(screen.getByRole("searchbox"));
    await userEvent.type(screen.getByRole("searchbox"), "nothing like it");
    expect(screen.getByText("No result for this search.")).toBeInTheDocument();
  });

  it("sorts by value, both ways", async () => {
    renderWithAuth(<AccountsPage />);
    await waitFor(() =>
      expect(screen.getByText(/Converted: fiat/)).toBeInTheDocument(),
    );
    const names = () =>
      screen
        .getAllByRole("link")
        .map((link) => link.textContent)
        .filter((name) => name === "Savings" || name === "Ledger");

    await userEvent.click(screen.getByRole("button", { name: "Value" }));
    expect(names()).toEqual(["Savings", "Ledger"]);

    await userEvent.click(screen.getByRole("button", { name: "Value" }));
    expect(names()).toEqual(["Ledger", "Savings"]);
  });

  it("invites a first account when there is none", async () => {
    rows = [];
    renderWithAuth(<AccountsPage />);

    expect(
      await screen.findByText(/No account yet. Add the first one/),
    ).toBeInTheDocument();
  });

  it("opens a new account's page once it is created", async () => {
    respond("accounts", (query) =>
      hasStep(query, "insert")
        ? { data: { id: "new-account" }, error: null }
        : { data: rows, error: null },
    );
    renderWithAuth(<AccountsPage />);
    await screen.findByRole("link", { name: "Savings" });

    await userEvent.click(screen.getByRole("button", { name: "Add account" }));
    await userEvent.type(await screen.findByLabelText("Name"), "Joint account");
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Add account",
      }),
    );

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/accounts/view?id=new-account"),
    );
  });

  it("renames an account and reloads the list", async () => {
    renderWithAuth(<AccountsPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Rename Savings" }),
    );
    await userEvent.type(await screen.findByLabelText("Name"), " pot");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(
        queriesOn("accounts").some((query) => hasStep(query, "update")),
      ).toBe(true),
    );
    await waitFor(() =>
      expect(
        queriesOn("accounts").filter((query) => hasStep(query, "select")),
      ).toHaveLength(2),
    );
  });

  it("deletes an account and reloads the list", async () => {
    renderWithAuth(<AccountsPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete Savings" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete" }),
    );

    await waitFor(() =>
      expect(success).toHaveBeenCalledWith("Savings deleted"),
    );
    expect(
      hasStep(
        queriesOn("accounts").find((query) => hasStep(query, "delete"))!,
        "eq",
      ),
    ).toEqual(["eq", "id", "savings"]);
  });

  it("reports a refused deletion", async () => {
    respond("accounts", (query) =>
      hasStep(query, "delete")
        ? { data: null, error: new Error("refused") }
        : { data: rows, error: null },
    );
    renderWithAuth(<AccountsPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete Savings" }),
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
  });

  it("says when the reference lists could not be read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    respond("networks", { data: null, error: new Error("refused") });
    renderWithAuth(<AccountsPage />);

    expect(
      await screen.findByText(
        "Something went wrong. Try again, and tell us if it persists.",
      ),
    ).toBeInTheDocument();
  });

  it("renders nothing without a signed-in user", () => {
    const { container } = renderWithAuth(<AccountsPage />, {
      user: null,
      session: null,
    });
    expect(container).toBeEmptyDOMElement();
    expect(queriesOn("accounts")).toHaveLength(0);
  });
});
