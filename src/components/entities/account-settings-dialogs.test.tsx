import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DeleteAccountDialog } from "@/components/entities/delete-account-dialog";
import { EraseDataDialog } from "@/components/entities/erase-data-dialog";
import { renderWithAuth } from "@/test/render";

const deleteOwnAccount = vi.fn();
const eraseOwnData = vi.fn();
const toastError = vi.fn();
const success = vi.fn();

vi.mock("@/lib/repositories", () => ({
  profilesRepository: {
    deleteOwnAccount: (...args: unknown[]) => deleteOwnAccount(...args),
    eraseOwnData: () => eraseOwnData(),
  },
}));
vi.mock("@/i18n/use-error-messages", async (original) => ({
  ...(await original<typeof import("@/i18n/use-error-messages")>()),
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

describe("the delete account dialog", () => {
  async function openAndType(text: string) {
    await userEvent.click(
      screen.getByRole("button", { name: "Delete my account" }),
    );
    const field = await screen.findByLabelText(
      "Type WittyFalcon4821 to confirm",
    );
    if (text) await userEvent.type(field, text);
    return field;
  }

  it("waits for the username, typed in any case", async () => {
    renderWithAuth(<DeleteAccountDialog username="WittyFalcon4821" />);
    const field = await openAndType("witty");

    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();

    await userEvent.type(field, "falcon4821 ");
    expect(field).toHaveAttribute("aria-invalid", "false");
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });

  it("asks once more, then deletes, signs out and leaves for the login screen", async () => {
    const { auth } = renderWithAuth(
      <DeleteAccountDialog username="WittyFalcon4821" />,
    );
    await openAndType("WittyFalcon4821");
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      screen.getByRole("heading", { name: "Are you really sure?" }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Yes, delete my account" }),
    );

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login/"));
    expect(deleteOwnAccount).toHaveBeenCalledWith("WittyFalcon4821");
    expect(auth.signOut).toHaveBeenCalled();
  });

  it("goes back to the first step on request", async () => {
    renderWithAuth(<DeleteAccountDialog username="WittyFalcon4821" />);
    await openAndType("WittyFalcon4821");
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    await userEvent.click(screen.getByRole("button", { name: "Go back" }));

    expect(
      screen.getByRole("heading", { name: "Delete your account" }),
    ).toBeInTheDocument();
  });

  it("reports a refusal, such as the one a superadmin gets, and stays", async () => {
    deleteOwnAccount.mockRejectedValueOnce(
      new Error("A superadmin account cannot be deleted from the application."),
    );
    renderWithAuth(<DeleteAccountDialog username="WittyFalcon4821" />);
    await openAndType("WittyFalcon4821");
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Yes, delete my account" }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "deleteOwnAccount",
        expect.any(Error),
      ),
    );
    expect(
      screen.getByRole("button", { name: "Yes, delete my account" }),
    ).toBeEnabled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("forgets what was typed once closed", async () => {
    renderWithAuth(<DeleteAccountDialog username="WittyFalcon4821" />);
    await openAndType("WittyFalcon4821");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    const field = await openAndType("");
    expect(field).toHaveValue("");
  });
});

describe("the erase data dialog", () => {
  it("lists what goes and what stays, and no longer mentions a name", async () => {
    renderWithAuth(<EraseDataDialog />);
    await userEvent.click(
      screen.getByRole("button", { name: "Erase my data" }),
    );

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(/device, browser, IP address and country/);
    expect(dialog).toHaveTextContent(/Every account you track/);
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
      screen.getAllByRole("button", { name: "Erase my data" }).at(-1)!,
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
    await screen.findByRole("dialog");
    await userEvent.click(
      screen.getAllByRole("button", { name: "Erase my data" }).at(-1)!,
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("eraseData", expect.any(Error)),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
