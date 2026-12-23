import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AddressesPage from "@/app/(app)/(signed-in)/addresses/page";
import type { AddressRow } from "@/lib/queries";
import { CATALOG, account, address } from "@/test/fixtures";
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

const NETWORKS = [
  ...CATALOG.networks,
  {
    code: "bitcoin",
    name: "Bitcoin",
    native_currency_id: 31,
    created_at: "",
    updated_at: "",
  },
];

function row(fields: Partial<AddressRow>, owner: AddressRow["account"]) {
  return { ...address(fields), account: owner };
}

const ledger = {
  id: "ledger",
  name: "Ledger",
  type: "crypto",
  source: "onchain",
  network_code: "ethereum",
};
const binance = {
  id: "binance",
  name: "Binance",
  type: "crypto",
  source: "exchange",
  network_code: null,
};

const ROWS: AddressRow[] = [
  row(
    {
      id: "a1",
      account_id: "ledger",
      address: "0x52908400098527886e0f7030069857d2e4169ee7",
      label: "Cold",
      created_at: "2026-03-01T00:00:00Z",
    },
    ledger,
  ),
  row(
    {
      id: "a2",
      account_id: "binance",
      network_code: "bitcoin",
      address: "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq",
      created_at: "2026-04-01T00:00:00Z",
    },
    binance,
  ),
  row(
    {
      id: "a3",
      account_id: "binance",
      network_code: "solana",
      address: "So11111111111111111111111111111111111111112",
      created_at: "2026-05-01T00:00:00Z",
    },
    binance,
  ),
];

let rows = ROWS;
const writeText = vi.fn();

beforeEach(() => {
  rows = ROWS;
  respond("addresses", (query) =>
    hasStep(query, "delete")
      ? { data: null, error: null }
      : { data: rows, error: null },
  );
  respond("accounts", {
    data: [
      account({
        id: "ledger",
        name: "Ledger",
        type: "crypto",
        source: "onchain",
        network_code: "ethereum",
      }),
      account({
        id: "binance",
        name: "Binance",
        type: "crypto",
        source: "exchange",
      }),
    ],
    error: null,
  });
  respond("currencies", { data: CATALOG.currencies, error: null });
  respond("exchanges", { data: CATALOG.exchanges, error: null });
  respond("networks", { data: NETWORKS, error: null });
  respond("transaction_types", { data: CATALOG.transactionTypes, error: null });
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

const bodyRows = () => screen.getAllByRole("row").slice(1);

describe("the addresses page", () => {
  it("lists every address, newest first, with its network and account", async () => {
    renderWithAuth(<AddressesPage />);

    expect(await screen.findByText("Cold")).toBeInTheDocument();
    expect(bodyRows().map((entry) => entry.textContent)).toEqual([
      expect.stringContaining("solana"),
      expect.stringContaining("Bitcoin"),
      expect.stringContaining("Ethereum"),
    ]);
    expect(
      within(bodyRows()[2]).getByRole("link", { name: "Ledger" }),
    ).toHaveAttribute("href", "/accounts/view?id=ledger");
    expect(hasStep(queriesOn("addresses")[0], "eq")).toEqual([
      "eq",
      "user_id",
      "user-1",
    ]);
  });

  it("filters by network, and back to every network", async () => {
    renderWithAuth(<AddressesPage />);
    await screen.findByText("Cold");

    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(
      await screen.findByRole("option", { name: "Bitcoin" }),
    );
    expect(bodyRows()).toHaveLength(1);
    expect(bodyRows()[0]).toHaveTextContent("Bitcoin");

    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(
      await screen.findByRole("option", { name: "All networks" }),
    );
    expect(bodyRows()).toHaveLength(3);
  });

  it("searches the labels and the accounts", async () => {
    renderWithAuth(<AddressesPage />);
    await screen.findByText("Cold");

    await userEvent.type(screen.getByRole("searchbox"), "cold");
    expect(bodyRows()).toHaveLength(1);

    await userEvent.type(screen.getByRole("searchbox"), "er than ice");
    expect(screen.getByText("No result for this search.")).toBeInTheDocument();
  });

  it("sorts on every column", async () => {
    renderWithAuth(<AddressesPage />);
    await screen.findByText("Cold");

    await userEvent.click(screen.getByRole("button", { name: "Account" }));
    expect(bodyRows()[0]).toHaveTextContent("Binance");

    await userEvent.click(screen.getByRole("button", { name: "Network" }));
    expect(bodyRows()[0]).toHaveTextContent("Bitcoin");

    await userEvent.click(screen.getByRole("button", { name: "Address" }));
    expect(bodyRows()[0]).toHaveTextContent("0x5290");
  });

  it("invites a first address when there is none", async () => {
    rows = [];
    renderWithAuth(<AddressesPage />);

    expect(await screen.findByText(/No address yet/)).toBeInTheDocument();
  });

  it("copies an address, and says when it could not", async () => {
    renderWithAuth(<AddressesPage />);
    await screen.findByText("Cold");

    await userEvent.click(
      within(bodyRows()[2]).getByRole("button", { name: "Copy the address" }),
    );
    expect(writeText).toHaveBeenCalledWith(
      "0x52908400098527886e0f7030069857d2e4169ee7",
    );
    await waitFor(() => expect(success).toHaveBeenCalledWith("Address copied"));

    writeText.mockRejectedValueOnce(new Error("denied"));
    await userEvent.click(
      within(bodyRows()[0]).getByRole("button", { name: "Copy the address" }),
    );
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("copyAddress", expect.any(Error)),
    );
  });

  it("keeps the last address of a wallet, and deletes any other", async () => {
    renderWithAuth(<AddressesPage />);
    await screen.findByText("Cold");

    expect(
      within(bodyRows()[2]).getByRole("button", {
        name: "Delete this address",
      }),
    ).toBeDisabled();

    await userEvent.click(
      within(bodyRows()[0]).getByRole("button", {
        name: "Delete this address",
      }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete" }),
    );

    await waitFor(() =>
      expect(success).toHaveBeenCalledWith("Address deleted"),
    );
  });

  it("reports an address that could not be deleted", async () => {
    respond("addresses", (query) =>
      hasStep(query, "delete")
        ? { data: null, error: new Error("refused") }
        : { data: rows, error: null },
    );
    renderWithAuth(<AddressesPage />);
    await screen.findByText("Cold");

    await userEvent.click(
      within(bodyRows()[0]).getByRole("button", {
        name: "Delete this address",
      }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete" }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "deleteAddress",
        expect.any(Error),
      ),
    );
  });

  it("relabels an address and reloads both lists", async () => {
    renderWithAuth(<AddressesPage />);
    await screen.findByText("Cold");

    await userEvent.click(
      within(bodyRows()[2]).getByRole("button", { name: "Edit the label" }),
    );
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Save",
      }),
    );

    await waitFor(() =>
      expect(
        queriesOn("addresses").filter((query) => hasStep(query, "select")),
      ).toHaveLength(2),
    );
    expect(queriesOn("accounts")).toHaveLength(2);
  });

  it("offers to add an address once the networks are known", async () => {
    renderWithAuth(<AddressesPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Add address" }),
    );
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("offers neither adding nor editing without the networks", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    respond("networks", { data: null, error: new Error("refused") });
    renderWithAuth(<AddressesPage />);
    await screen.findByText("Cold");

    expect(screen.queryByRole("button", { name: "Add address" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Edit the label" })).toBeNull();
    expect(bodyRows()[2]).toHaveTextContent("ethereum");
  });

  it("renders nothing without a signed-in user", () => {
    const { container } = renderWithAuth(<AddressesPage />, {
      user: null,
      session: null,
    });
    expect(container).toBeEmptyDOMElement();
  });
});
