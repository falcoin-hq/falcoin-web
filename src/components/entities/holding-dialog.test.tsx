import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HoldingDialog } from "@/components/entities/holding-dialog";
import { CATALOG, EUR, account, currency, holding } from "@/test/fixtures";

const create = vi.fn();
const update = vi.fn();

vi.mock("@/lib/repositories", () => ({
  holdingsRepository: {
    create: (...args: unknown[]) => create(...args),
    update: (...args: unknown[]) => update(...args),
  },
}));

const toastError = vi.fn();
vi.mock("@/i18n/use-error-messages", async (original) => ({
  ...(await original<typeof import("@/i18n/use-error-messages")>()),
  useToastError: () => toastError,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

async function openDialog() {
  await userEvent.click(screen.getByRole("button", { name: "Open" }));
  await screen.findByRole("dialog");
}

async function currencyOptions() {
  await userEvent.click(screen.getByLabelText("Currency"));
  const listbox = await screen.findByRole("listbox");
  return Array.from(listbox.querySelectorAll('[role="option"]')).map((option) =>
    option.textContent?.trim(),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  create.mockResolvedValue(undefined);
  update.mockResolvedValue(undefined);
});

describe("the holding dialog", () => {
  it("offers fiat currencies to a bank account, liquid by default", async () => {
    render(
      <HoldingDialog
        userId="user-1"
        account={account()}
        currencies={CATALOG.currencies}
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();

    expect(screen.getByLabelText("Balance")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Liquid" })).toBeChecked();
    expect(await currencyOptions()).toEqual(["EUR — Euro", "USD — US dollar"]);
  });

  it("searches crypto currencies for a crypto account, and asks for a quantity", async () => {
    render(
      <HoldingDialog
        userId="user-1"
        account={account({ type: "crypto", source: "manual" })}
        currencies={CATALOG.currencies}
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();

    expect(screen.getByLabelText("Quantity")).toBeInTheDocument();

    const picker = screen.getByRole("combobox", { name: "Currency" });
    expect(picker).toHaveValue("");

    await userEvent.type(picker, "e");
    const listbox = await screen.findByRole("listbox");
    const options = Array.from(listbox.querySelectorAll('[role="option"]')).map(
      (option) => option.textContent?.trim(),
    );
    expect(options).toContain("ETH — Ethereum (#2)");
    expect(options.some((option) => option?.startsWith("EUR"))).toBe(false);
  });

  it("asks an other account what the asset is", async () => {
    render(
      <HoldingDialog
        userId="user-1"
        account={account({ type: "other", name: "Property" })}
        currencies={CATALOG.currencies}
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();

    await userEvent.type(screen.getByLabelText("Value"), "10000");
    await userEvent.click(screen.getByRole("button", { name: "Add asset" }));

    expect(
      await screen.findByText("Say what this asset is"),
    ).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText("What it is"), "Property fund");
    await userEvent.click(screen.getByRole("checkbox", { name: "Liquid" }));
    await userEvent.click(screen.getByRole("button", { name: "Add asset" }));

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        "user-1",
        "account-1",
        expect.objectContaining({
          name: "Property fund",
          amount: "10000",
          currency_id: String(EUR.id),
          is_liquid: false,
        }),
      ),
    );
  });

  it("edits an asset where it stands", async () => {
    render(
      <HoldingDialog
        userId="user-1"
        account={account()}
        currencies={CATALOG.currencies}
        holding={holding({ amount: 250.5, is_liquid: false })}
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();

    expect(screen.getByLabelText("Balance")).toHaveValue("250.5");
    expect(screen.getByRole("checkbox", { name: "Liquid" })).not.toBeChecked();

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("holding-1", expect.anything()),
    );
  });

  it("reports a refused edit and a refused addition", async () => {
    update.mockRejectedValueOnce(new Error("refused"));
    const { unmount } = render(
      <HoldingDialog
        userId="user-1"
        account={account()}
        currencies={CATALOG.currencies}
        holding={holding({ name: "Savings pot" })}
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();
    expect(screen.getByLabelText("Label")).toHaveValue("Savings pot");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("saveAsset", expect.any(Error)),
    );
    unmount();

    create.mockRejectedValueOnce(new Error("refused"));
    render(
      <HoldingDialog
        userId="user-1"
        account={account()}
        currencies={CATALOG.currencies}
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();
    await userEvent.type(screen.getByLabelText("Balance"), "10");
    await userEvent.click(screen.getByRole("button", { name: "Add asset" }));
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("addAsset", expect.any(Error)),
    );
  });

  it("starts without a currency when the euro is not in the catalog", async () => {
    render(
      <HoldingDialog
        userId="user-1"
        account={account()}
        currencies={[currency({ id: 2, key: "USD", kind: "fiat" })]}
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();

    expect(screen.getByRole("combobox", { name: "Currency" })).toHaveValue("");
  });

  it("allows two decimals for a currency it cannot find", async () => {
    render(
      <HoldingDialog
        userId="user-1"
        account={account()}
        currencies={CATALOG.currencies}
        holding={holding({ currency_id: 777, amount: 1.234 })}
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText(/at most 2 decimals/)).toBeInTheDocument();
    expect(update).not.toHaveBeenCalled();
  });

  it("asks for an amount on an account of an unknown type", async () => {
    render(
      <HoldingDialog
        userId="user-1"
        account={account({ type: "pension" })}
        currencies={CATALOG.currencies}
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();

    expect(screen.getByLabelText("Value")).toBeInTheDocument();
  });
});
