import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  AccountDialog,
  accountFormValues,
} from "@/components/entities/account-dialog";
import { CATALOG, account, address } from "@/test/fixtures";

const create = vi.fn();
const rename = vi.fn();

vi.mock("@/lib/repositories", () => ({
  accountsRepository: {
    create: (...args: unknown[]) => create(...args),
    rename: (...args: unknown[]) => rename(...args),
  },
}));

const toastError = vi.fn();
vi.mock("@/i18n/use-error-messages", async (original) => ({
  ...(await original<typeof import("@/i18n/use-error-messages")>()),
  useToastError: () => toastError,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

async function openDialog(name: RegExp) {
  await userEvent.click(screen.getByRole("button", { name }));
  await screen.findByRole("dialog");
}

const wallet = () =>
  account({
    name: "Cold wallet",
    type: "crypto",
    source: "onchain",
    network_code: "ethereum",
    addresses: [address()],
  });

beforeEach(() => {
  vi.clearAllMocks();
  create.mockResolvedValue("new-account");
  rename.mockResolvedValue(undefined);
});

describe("the account dialog", () => {
  it("starts on a bank account, asking for nothing but a name", async () => {
    render(
      <AccountDialog
        userId="user-1"
        catalog={CATALOG}
        onSaved={vi.fn()}
        triggerContent="Add"
      />,
    );
    await openDialog(/Add/);

    expect(screen.getByRole("radio", { name: "Bank" })).toBeChecked();
    expect(
      screen.queryByRole("radio", { name: "Manual" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Address")).not.toBeInTheDocument();
  });

  it("asks a crypto account for its source, then what the source needs", async () => {
    render(
      <AccountDialog
        userId="user-1"
        catalog={CATALOG}
        onSaved={vi.fn()}
        triggerContent="Add"
      />,
    );
    await openDialog(/Add/);

    await userEvent.click(screen.getByRole("radio", { name: "Crypto" }));
    expect(screen.getByRole("radio", { name: "Manual" })).toBeChecked();
    expect(screen.queryByLabelText("Address")).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("radio", { name: "On-chain wallet" }),
    );
    expect(screen.getByLabelText("Address")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: "Other" }));
    expect(
      screen.queryByRole("radio", { name: "Manual" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Address")).not.toBeInTheDocument();
  });

  it("creates the account for the signed-in user, and hands back its id", async () => {
    const onSaved = vi.fn();
    render(
      <AccountDialog
        userId="user-1"
        catalog={CATALOG}
        onSaved={onSaved}
        triggerContent="Add"
      />,
    );
    await openDialog(/Add/);

    await userEvent.type(screen.getByLabelText("Name"), "Current account");
    await userEvent.click(screen.getByRole("button", { name: "Add account" }));

    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create).toHaveBeenCalledWith(
      "user-1",
      expect.objectContaining({ type: "bank", name: "Current account" }),
    );
    expect(onSaved).toHaveBeenCalledWith("new-account");
  });

  it("refuses a wallet without a network", async () => {
    render(
      <AccountDialog
        userId="user-1"
        catalog={CATALOG}
        onSaved={vi.fn()}
        triggerContent="Add"
      />,
    );
    await openDialog(/Add/);

    await userEvent.click(screen.getByRole("radio", { name: "Crypto" }));
    await userEvent.click(
      screen.getByRole("radio", { name: "On-chain wallet" }),
    );
    await userEvent.type(screen.getByLabelText("Name"), "Ledger");
    await userEvent.click(screen.getByRole("button", { name: "Add account" }));

    expect(await screen.findByText("Choose a network")).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it("only renames an existing account", async () => {
    render(
      <AccountDialog
        userId="user-1"
        catalog={CATALOG}
        account={wallet()}
        onSaved={vi.fn()}
        triggerContent="Edit"
      />,
    );
    await openDialog(/Edit/);

    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Address")).not.toBeInTheDocument();
    expect(screen.getByText(/Crypto · On-chain wallet/)).toBeInTheDocument();

    const name = screen.getByLabelText("Name");
    await userEvent.clear(name);
    await userEvent.type(name, "Hardware wallet");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(rename).toHaveBeenCalledWith("account-1", "Hardware wallet"),
    );
    expect(create).not.toHaveBeenCalled();
  });

  it("adds an exchange account with the exchange picked", async () => {
    render(
      <AccountDialog
        userId="user-1"
        catalog={CATALOG}
        onSaved={vi.fn()}
        triggerContent="Add"
      />,
    );
    await openDialog(/Add/);

    await userEvent.click(screen.getByRole("radio", { name: "Crypto" }));
    await userEvent.click(screen.getByRole("radio", { name: "Exchange" }));
    await userEvent.type(screen.getByLabelText("Name"), "Binance main");
    await userEvent.click(screen.getByRole("combobox", { name: "Exchange" }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Binance" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Add account" }));

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        "user-1",
        expect.objectContaining({
          source: "exchange",
          exchange_code: "binance",
        }),
      ),
    );
  });

  it("names each network with the ticker of its fee currency", async () => {
    render(
      <AccountDialog
        userId="user-1"
        catalog={{
          ...CATALOG,
          networks: [
            ...CATALOG.networks,
            {
              code: "tron",
              name: "Tron",
              native_currency_id: 999,
              created_at: "",
              updated_at: "",
            },
          ],
        }}
        onSaved={vi.fn()}
        triggerContent="Add"
      />,
    );
    await openDialog(/Add/);
    await userEvent.click(screen.getByRole("radio", { name: "Crypto" }));
    await userEvent.click(
      screen.getByRole("radio", { name: "On-chain wallet" }),
    );
    await userEvent.click(screen.getByLabelText("Network"));

    expect(
      await screen.findByRole("option", { name: "Ethereum (ETH)" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Tron ()" })).toBeInTheDocument();
  });

  it("waits for the catalog before it can be submitted", async () => {
    render(
      <AccountDialog
        userId="user-1"
        catalog={null}
        onSaved={vi.fn()}
        triggerContent="Add"
      />,
    );
    await openDialog(/Add/);

    expect(screen.getByRole("button", { name: "Add account" })).toBeDisabled();
  });

  it("reports a refused creation and stays open", async () => {
    create.mockRejectedValueOnce(new Error("refused"));
    render(
      <AccountDialog
        userId="user-1"
        catalog={CATALOG}
        onSaved={vi.fn()}
        triggerContent="Add"
      />,
    );
    await openDialog(/Add/);
    await userEvent.type(screen.getByLabelText("Name"), "Savings");
    await userEvent.click(screen.getByRole("button", { name: "Add account" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("addAccount", expect.any(Error)),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("reports a refused rename", async () => {
    rename.mockRejectedValueOnce(new Error("refused"));
    render(
      <AccountDialog
        userId="user-1"
        catalog={CATALOG}
        account={account()}
        onSaved={vi.fn()}
        triggerContent="Edit"
      />,
    );
    await openDialog(/Edit/);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("saveAccount", expect.any(Error)),
    );
  });
});

describe("accountFormValues", () => {
  it("starts from what the account is", () => {
    expect(accountFormValues(wallet())).toEqual({
      type: "crypto",
      source: "onchain",
      name: "Cold wallet",
      exchange_code: "",
      network_code: "ethereum",
      address: "0x52908400098527886e0f7030069857d2e4169ee7",
    });
  });

  it("falls back on safe values for anything it does not recognise", () => {
    expect(
      accountFormValues(
        account({
          type: "savings",
          source: "airdrop",
          exchange_code: "kraken",
        }),
      ),
    ).toMatchObject({
      type: "other",
      source: "manual",
      exchange_code: "kraken",
    });
    expect(accountFormValues(account())).toMatchObject({
      source: "manual",
      address: "",
    });
  });
});
