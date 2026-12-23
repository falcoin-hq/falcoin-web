import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  TransactionDialog,
  toLocalInput,
} from "@/components/entities/transaction-dialog";
import { CATALOG, account, transaction } from "@/test/fixtures";

const create = vi.fn();
const update = vi.fn();
const recategorize = vi.fn();
const toastError = vi.fn();

vi.mock("@/lib/repositories", () => ({
  transactionsRepository: {
    create: (...args: unknown[]) => create(...args),
    update: (...args: unknown[]) => update(...args),
    recategorize: (...args: unknown[]) => recategorize(...args),
  },
}));

vi.mock("@/i18n/use-error-messages", async (original) => ({
  ...(await original<typeof import("@/i18n/use-error-messages")>()),
  useToastError: () => toastError,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

const exchange = account({
  id: "account-1",
  name: "Binance",
  type: "crypto",
  source: "exchange",
  exchange_code: "binance",
});
const paper = account({
  id: "account-2",
  name: "Paper wallet",
  type: "crypto",
  source: "manual",
});

async function openDialog() {
  await userEvent.click(screen.getByRole("button", { name: "Open" }));
  await screen.findByRole("dialog");
}

beforeEach(() => {
  vi.clearAllMocks();
  create.mockResolvedValue(undefined);
  update.mockResolvedValue(undefined);
  recategorize.mockResolvedValue(undefined);
});

describe("the transaction dialog", () => {
  it("recategorises with the category, the other side and a note, and nothing else", async () => {
    render(
      <TransactionDialog
        userId="user-1"
        accounts={[exchange, paper]}
        catalog={CATALOG}
        transaction={transaction()}
        mode="recategorize"
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();

    expect(screen.getByLabelText("Category")).toBeInTheDocument();
    expect(screen.getByLabelText("Other side")).toBeInTheDocument();
    expect(screen.getByLabelText("Note")).toBeInTheDocument();
    expect(screen.queryByLabelText("Sent")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Date")).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Note"), "To my paper wallet");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(recategorize).toHaveBeenCalledWith(
        "transaction-1",
        expect.objectContaining({
          note: "To my paper wallet",
          type_code: "uncategorized",
        }),
      ),
    );
  });

  it("offers only the accounts filled by hand when adding one", async () => {
    render(
      <TransactionDialog
        userId="user-1"
        accounts={[exchange, paper]}
        catalog={CATALOG}
        mode="create"
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();

    await userEvent.click(screen.getByLabelText("Account"));
    const listbox = await screen.findByRole("listbox");
    const options = Array.from(listbox.querySelectorAll('[role="option"]')).map(
      (option) => option.textContent?.trim(),
    );
    expect(options).toEqual(["Paper wallet"]);
  });

  it("says so when there is no account to add one to", async () => {
    render(
      <TransactionDialog
        userId="user-1"
        accounts={[exchange]}
        catalog={CATALOG}
        mode="create"
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();

    expect(
      screen.getByText(/typed in on accounts you fill by hand/),
    ).toBeInTheDocument();
  });

  it("refuses a transaction where nothing moved", async () => {
    render(
      <TransactionDialog
        userId="user-1"
        accounts={[paper]}
        catalog={CATALOG}
        mode="create"
        onSaved={vi.fn()}
        triggerContent="Open"
      />,
    );
    await openDialog();

    await userEvent.click(
      screen.getByRole("button", { name: "Add transaction" }),
    );

    expect(
      await screen.findByText(/sent, received, or both/),
    ).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });
});

describe("the transaction dialog, in each mode", () => {
  const typed = transaction({
    account_id: "account-2",
    account: {
      id: "account-2",
      name: "Paper wallet",
      type: "crypto",
      source: "manual",
    },
    sent_amount: 0.5,
    sent_currency_id: 31,
    received_amount: null,
    received_currency_id: null,
    fee_amount: 0.0001,
    fee_currency_id: 31,
    counterparty_account_id: "account-1",
    note: "Moved to cold storage",
  });

  function renderMode(
    mode: "create" | "edit" | "recategorize",
    props: Partial<React.ComponentProps<typeof TransactionDialog>> = {},
  ) {
    const onSaved = vi.fn();
    render(
      <TransactionDialog
        userId="user-1"
        accounts={[exchange, paper]}
        catalog={CATALOG}
        mode={mode}
        onSaved={onSaved}
        triggerContent="Open"
        {...props}
      />,
    );
    return onSaved;
  }

  it("names itself after what it does", async () => {
    renderMode("create");
    await openDialog();
    expect(
      screen.getByRole("heading", { name: "Add a transaction" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/For an account you fill by hand/),
    ).toBeInTheDocument();
  });

  it("edits every field of a transaction typed by hand", async () => {
    const onSaved = renderMode("edit", { transaction: typed });
    await openDialog();

    expect(
      screen.getByRole("heading", { name: "Edit transaction" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Sent")).toHaveValue("0.5");
    expect(screen.getByLabelText("Received")).toHaveValue("");
    expect(screen.getByLabelText("Fee")).toHaveValue("0.0001");
    expect(screen.getByLabelText("Note")).toHaveValue("Moved to cold storage");
    expect(screen.getByRole("combobox", { name: "Account" })).toHaveAttribute(
      "data-disabled",
    );
    expect(
      screen.getByRole("combobox", { name: "Other side" }),
    ).toHaveTextContent("Binance");

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(update).toHaveBeenCalledWith(
      "transaction-1",
      expect.objectContaining({
        account_id: "account-2",
        sent_amount: "0.5",
        sent_currency_id: "31",
        counterparty_account_id: "account-1",
      }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("starts an edit with no other side and no note when it has none", async () => {
    renderMode("edit", {
      transaction: { ...typed, counterparty_account_id: null, note: null },
    });
    await openDialog();

    expect(screen.getByLabelText("Note")).toHaveValue("");
    expect(
      screen.getByRole("combobox", { name: "Other side" }),
    ).toHaveTextContent("None");
  });

  it("reports a refused edit and stays open", async () => {
    update.mockRejectedValueOnce(new Error("refused"));
    renderMode("edit", { transaction: typed });
    await openDialog();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "saveTransaction",
        expect.any(Error),
      ),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("adds a transaction on the account asked for, and closes", async () => {
    const onSaved = renderMode("create", { defaultAccountId: "account-2" });
    await openDialog();

    await userEvent.type(screen.getByLabelText("Received"), "2");
    await userEvent.click(
      screen.getByRole("combobox", { name: "Received currency" }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: /Bitcoin/ }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Add transaction" }),
    );

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(create).toHaveBeenCalledWith(
      "user-1",
      expect.objectContaining({
        account_id: "account-2",
        received_amount: "2",
        received_currency_id: "31",
      }),
    );
  });

  it("falls back on the first account filled by hand", async () => {
    renderMode("create", { defaultAccountId: "account-1" });
    await openDialog();

    expect(screen.getByRole("combobox", { name: "Account" })).toHaveTextContent(
      "Paper wallet",
    );
  });

  it("reports a refused addition", async () => {
    create.mockRejectedValueOnce(new Error("refused"));
    renderMode("create", {
      transaction: undefined,
      defaultAccountId: "account-2",
      catalog: null,
    });
    await openDialog();
    await userEvent.type(screen.getByLabelText("Sent"), "1");
    await userEvent.click(
      screen.getByRole("button", { name: "Add transaction" }),
    );
    expect(await screen.findByText("Choose a currency")).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it("reports a refused addition from the database", async () => {
    create.mockRejectedValueOnce(new Error("refused"));
    renderMode("create");
    await openDialog();
    await userEvent.type(screen.getByLabelText("Received"), "2");
    await userEvent.click(
      screen.getByRole("combobox", { name: "Received currency" }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: /Bitcoin/ }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Add transaction" }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "addTransaction",
        expect.any(Error),
      ),
    );
  });

  it("recategorises without offering the account it is on as the other side", async () => {
    const onSaved = renderMode("recategorize", {
      transaction: transaction({
        counterparty_account_id: "account-2",
        note: "Earlier note",
      }),
    });
    await openDialog();

    expect(
      screen.getByRole("heading", { name: "Recategorise" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/comes from a synchronised account/),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Note")).toHaveValue("Earlier note");

    await userEvent.click(screen.getByRole("combobox", { name: "Other side" }));
    const listbox = await screen.findByRole("listbox");
    expect(
      Array.from(listbox.querySelectorAll('[role="option"]')).map((option) =>
        option.textContent?.trim(),
      ),
    ).toEqual(["None", "Paper wallet"]);
    await userEvent.click(screen.getByRole("option", { name: "None" }));

    await userEvent.click(screen.getByRole("combobox", { name: "Category" }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Own transfer" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(recategorize).toHaveBeenCalledWith("transaction-1", {
      type_code: "self_transfer",
      counterparty_account_id: "",
      note: "Earlier note",
    });
  });

  it("reports a refused recategorisation", async () => {
    recategorize.mockRejectedValueOnce(new Error("refused"));
    renderMode("recategorize", { transaction: transaction(), catalog: null });
    await openDialog();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "recategorizeTransaction",
        expect.any(Error),
      ),
    );
  });

  it("asks for the full form when there is nothing to recategorise", async () => {
    renderMode("recategorize");
    await openDialog();

    expect(screen.getByLabelText("Sent")).toBeInTheDocument();
  });
});

describe("toLocalInput", () => {
  it("renders a timestamp as a datetime-local value, to the minute", () => {
    expect(toLocalInput(new Date(2026, 8, 26, 14, 5, 59))).toBe(
      "2026-09-26T14:05",
    );
    expect(toLocalInput(new Date(2026, 8, 26, 14, 5).toISOString())).toBe(
      "2026-09-26T14:05",
    );
  });
});
