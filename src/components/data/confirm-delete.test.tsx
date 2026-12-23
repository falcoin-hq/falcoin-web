import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDelete } from "@/components/data/confirm-delete";

function renderConfirm(onConfirm: () => Promise<boolean>) {
  render(
    <ConfirmDelete
      label="Savings"
      description="The account is removed."
      onConfirm={onConfirm}
    />,
  );
}

describe("ConfirmDelete", () => {
  it("asks before deleting, and closes once it is done", async () => {
    const onConfirm = vi.fn(async () => true);
    renderConfirm(onConfirm);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete Savings" }),
    );
    expect(
      await screen.findByRole("alertdialog", { name: "Delete Savings?" }),
    ).toHaveTextContent("The account is removed.");

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
  });

  it("stays open when the deletion failed", async () => {
    renderConfirm(async () => false);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete Savings" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete" }),
    );

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled(),
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("says why it is disabled", () => {
    render(
      <ConfirmDelete
        label="Binance"
        description="Removed."
        onConfirm={vi.fn()}
        disabled
        disabledReason="Synchronised accounts are deleted at the source."
      />,
    );

    const trigger = screen.getByRole("button", { name: "Delete Binance" });
    expect(trigger).toBeDisabled();
    expect(trigger).toHaveAttribute(
      "title",
      "Synchronised accounts are deleted at the source.",
    );
  });
});
