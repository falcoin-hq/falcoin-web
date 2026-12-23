import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AddressDialog } from "@/components/entities/address-dialog";
import type { AddressRow } from "@/lib/queries";
import { CATALOG, account, address } from "@/test/fixtures";

const create = vi.fn();
const relabel = vi.fn();
const toastError = vi.fn();
const success = vi.fn();

vi.mock("@/lib/repositories", () => ({
  addressesRepository: {
    create: (...args: unknown[]) => create(...args),
    relabel: (...args: unknown[]) => relabel(...args),
  },
}));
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

const exchange = account({
  id: "exchange",
  name: "Binance",
  type: "crypto",
  source: "exchange",
  exchange_code: "binance",
});
const wallet = account({
  id: "wallet",
  name: "Ledger",
  type: "crypto",
  source: "onchain",
  network_code: "ethereum",
});
const bank = account({ id: "bank", name: "Current account" });

const ETH_ADDRESS = "0x52908400098527886E0F7030069857D2E4169EE7";

beforeEach(() => {
  create.mockResolvedValue(undefined);
  relabel.mockResolvedValue(undefined);
});

function renderDialog(
  props: Partial<React.ComponentProps<typeof AddressDialog>> = {},
) {
  const onSaved = vi.fn();
  render(
    <AddressDialog
      userId="user-1"
      accounts={[bank, exchange, wallet]}
      networks={NETWORKS}
      onSaved={onSaved}
      triggerContent="Add address"
      {...props}
    />,
  );
  return onSaved;
}

async function open() {
  await userEvent.click(screen.getByRole("button", { name: "Add address" }));
  return screen.findByRole("dialog");
}

async function pick(label: string, option: string) {
  await userEvent.click(screen.getByLabelText(label));
  await userEvent.click(await screen.findByRole("option", { name: option }));
}

describe("the address dialog", () => {
  it("only offers crypto accounts, the first one chosen", async () => {
    renderDialog();
    await open();

    const account = screen.getByLabelText("Account");
    expect(account).toHaveTextContent("Binance (Crypto · Exchange)");
    await userEvent.click(account);
    expect(
      screen.queryByRole("option", { name: /Current account/ }),
    ).not.toBeInTheDocument();
  });

  it("asks for a crypto account first when there is none", async () => {
    renderDialog({ accounts: [bank] });
    await open();

    expect(
      screen.getByText(/Addresses belong to a crypto account/),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Add address" }).at(-1),
    ).toBeDisabled();
  });

  it("adds an address on the network picked for an exchange", async () => {
    const onSaved = renderDialog();
    await open();

    await pick("Network", "Ethereum");
    await userEvent.type(screen.getByLabelText("Address"), ETH_ADDRESS);
    await userEvent.type(screen.getByLabelText("Label"), "Deposit");
    await userEvent.click(
      screen.getAllByRole("button", { name: "Add address" }).at(-1)!,
    );

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(create).toHaveBeenCalledWith("user-1", {
      account_id: "exchange",
      network_code: "ethereum",
      address: ETH_ADDRESS,
      label: "Deposit",
    });
    expect(success).toHaveBeenCalledWith("Address added");
  });

  it("locks a wallet's address to the wallet's network", async () => {
    renderDialog({ defaultAccountId: "wallet" });
    await open();

    const network = screen.getByLabelText("Network");
    await waitFor(() => expect(network).toHaveTextContent("Ethereum"));
    expect(
      screen.getByText("A wallet only holds addresses on its own network."),
    ).toBeInTheDocument();
  });

  it("refuses an address that is not on the network", async () => {
    renderDialog();
    await open();

    await pick("Network", "Bitcoin");
    await userEvent.type(screen.getByLabelText("Address"), ETH_ADDRESS);
    await userEvent.click(
      screen.getAllByRole("button", { name: "Add address" }).at(-1)!,
    );

    expect(
      await screen.findByText("This is not an address on that network"),
    ).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it("asks for every missing field", async () => {
    renderDialog({ accounts: [exchange], defaultAccountId: "" });
    await open();
    await userEvent.click(
      screen.getAllByRole("button", { name: "Add address" }).at(-1)!,
    );

    expect(await screen.findByText("Choose an account")).toBeInTheDocument();
    expect(screen.getByText("Choose a network")).toBeInTheDocument();
    expect(screen.getByText("Enter the address")).toBeInTheDocument();
  });

  it("reports a refused address and stays open", async () => {
    create.mockRejectedValueOnce(new Error("duplicate"));
    renderDialog({ defaultAccountId: "wallet" });
    await open();

    await userEvent.type(screen.getByLabelText("Address"), ETH_ADDRESS);
    await userEvent.click(
      screen.getAllByRole("button", { name: "Add address" }).at(-1)!,
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("addAddress", expect.any(Error)),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  describe("on an address on file", () => {
    const row: AddressRow = {
      ...address({ label: "Cold" }),
      account: {
        id: "wallet",
        name: "Ledger",
        type: "crypto",
        source: "onchain",
        network_code: "ethereum",
      },
    };

    it("only changes the label", async () => {
      const onSaved = renderDialog({ address: row, triggerContent: "Edit" });
      await userEvent.click(screen.getByRole("button", { name: "Edit" }));
      await screen.findByRole("dialog");

      expect(screen.getByText(row.address)).toBeInTheDocument();
      expect(screen.queryByLabelText("Network")).not.toBeInTheDocument();

      const label = screen.getByLabelText("Label");
      expect(label).toHaveValue("Cold");
      await userEvent.clear(label);
      await userEvent.type(label, "Hot");
      await userEvent.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() => expect(onSaved).toHaveBeenCalled());
      expect(relabel).toHaveBeenCalledWith("address-1", "Hot");
      expect(success).toHaveBeenCalledWith("Address updated");
    });

    it("starts from an empty label when it has none, and reports a refusal", async () => {
      relabel.mockRejectedValueOnce(new Error("refused"));
      renderDialog({
        address: { ...row, label: null },
        triggerContent: "Edit",
      });
      await userEvent.click(screen.getByRole("button", { name: "Edit" }));
      await screen.findByRole("dialog");

      expect(screen.getByLabelText("Label")).toHaveValue("");
      await userEvent.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() =>
        expect(toastError).toHaveBeenCalledWith(
          "saveAddress",
          expect.any(Error),
        ),
      );
    });
  });
});
