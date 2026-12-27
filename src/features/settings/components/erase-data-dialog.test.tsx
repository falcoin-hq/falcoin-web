import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EraseDataDialog } from "@/features/settings/components/erase-data-dialog";
import { renderWithAuth } from "@/test/render";

const deleteOwnAccount = vi.fn();
const eraseOwnData = vi.fn();
const toastError = vi.fn();
const success = vi.fn();

vi.mock("@/features/settings/lib/repositories", () => ({
  deleteOwnAccount: (...args: unknown[]) => deleteOwnAccount(...args),
  eraseOwnData: () => eraseOwnData(),
}));
vi.mock("@/i18n/use-toast-error", () => ({
  useToastError: () => toastError,
}));
vi.mock("sonner", () => ({
  toast: { success: (...a: unknown[]) => success(...a) },
}));

const location = window.location;
const replace = vi.fn();

beforeEach(() => {
  deleteOwnAccount.mockResolvedValue(undefined);
  eraseOwnData.mockResolvedValue(undefined);
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...location, replace },
  });
});

afterEach(() => {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: location,
  });
  replace.mockReset();
});

describe("the erase data dialog", () => {
  it("lists what goes and what stays, and no longer mentions a name", async () => {
    renderWithAuth(<EraseDataDialog />);
    await userEvent.click(
      screen.getByRole("button", { name: "Erase my data" }),
    );

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(/device, browser, IP address and country/);
    expect(dialog).not.toHaveTextContent(/account you track/);
    expect(dialog).toHaveTextContent(/sign-in method sent about you/);
    expect(dialog).not.toHaveTextContent(/phone number|your name/i);
  });

  it("erases, refreshes the profile and closes", async () => {
    const { auth } = renderWithAuth(<EraseDataDialog />);
    await userEvent.click(
      screen.getByRole("button", { name: "Erase my data" }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Erase my data" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(eraseOwnData).toHaveBeenCalledTimes(1);
    expect(auth.refreshProfile).toHaveBeenCalled();
    expect(success).toHaveBeenCalledWith("Your data has been erased", {
      description: "Your account is still yours, and still open.",
    });
  });

  it("reports a failure and stays open", async () => {
    eraseOwnData.mockRejectedValueOnce(new Error("offline"));
    renderWithAuth(<EraseDataDialog />);
    await userEvent.click(
      screen.getByRole("button", { name: "Erase my data" }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Erase my data" }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("eraseData", expect.any(Error)),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
