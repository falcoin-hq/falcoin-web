import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SecurityKeyDialog } from "@/features/settings/components/security-key-dialog";
import { frMessage } from "@/test/intl";
import { renderWithAuth } from "@/test/render";

const registerSecurityKey = vi.fn();
const toastError = vi.fn();
const browser = vi.hoisted(() => ({ canUseSecurityKeys: true }));

vi.mock("@/lib/mfa/webauthn", () => ({
  canUseSecurityKeys: () => browser.canUseSecurityKeys,
  registerSecurityKey: (...args: unknown[]) => registerSecurityKey(...args),
}));
vi.mock("@/i18n/use-toast-error", () => ({
  useToastError: () => toastError,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

beforeEach(() => {
  browser.canUseSecurityKeys = true;
  registerSecurityKey.mockResolvedValue(undefined);
});

async function open(
  name = "Add a security key or passkey",
): Promise<HTMLElement> {
  await userEvent.click(screen.getByRole("button", { name }));
  return screen.findByRole("dialog");
}

describe("the security key dialog", () => {
  it("asks for a name before calling the browser", async () => {
    const onAdded = vi.fn();
    renderWithAuth(<SecurityKeyDialog onAdded={onAdded} />);
    const dialog = await open();

    await userEvent.click(within(dialog).getByRole("button", { name: "Add" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Give it a name",
    );
    expect(registerSecurityKey).not.toHaveBeenCalled();
  });

  it("names the key, adds it and closes", async () => {
    const onAdded = vi.fn();
    renderWithAuth(<SecurityKeyDialog onAdded={onAdded} />);
    const dialog = await open();

    await userEvent.type(within(dialog).getByLabelText("Name"), "Work laptop");
    await userEvent.click(within(dialog).getByRole("button", { name: "Add" }));

    await waitFor(() => expect(onAdded).toHaveBeenCalled());
    expect(registerSecurityKey).toHaveBeenCalledWith("Work laptop");
    expect(dialog).not.toBeInTheDocument();
  });

  it("reports a key that refused, and stays open for another try", async () => {
    registerSecurityKey.mockRejectedValueOnce({
      code: "ERROR_CEREMONY_ABORTED",
    });
    const onAdded = vi.fn();
    renderWithAuth(<SecurityKeyDialog onAdded={onAdded} />);
    const dialog = await open();

    await userEvent.type(within(dialog).getByLabelText("Name"), "YubiKey");
    await userEvent.click(within(dialog).getByRole("button", { name: "Add" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("addSecurityKey", {
        code: "ERROR_CEREMONY_ABORTED",
      }),
    );
    expect(onAdded).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
  });

  it("says so in a browser that cannot use security keys", async () => {
    browser.canUseSecurityKeys = false;
    renderWithAuth(<SecurityKeyDialog onAdded={vi.fn()} />);
    const dialog = await open();

    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "This browser cannot use security keys or passkeys.",
    );
    expect(within(dialog).getByRole("button", { name: "Add" })).toBeDisabled();
  });

  it("forgets the name typed once closed", async () => {
    renderWithAuth(<SecurityKeyDialog onAdded={vi.fn()} />);
    let dialog = await open();
    await userEvent.type(within(dialog).getByLabelText("Name"), "YubiKey");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel" }),
    );

    dialog = await open();
    expect(within(dialog).getByLabelText("Name")).toHaveValue("");
  });

  it("speaks French when the language is French", async () => {
    renderWithAuth(<SecurityKeyDialog onAdded={vi.fn()} />, {}, "fr");
    const dialog = await open(frMessage("settings.security.addKey"));

    expect(
      within(dialog).getByRole("heading", {
        name: frMessage("securityKey.title"),
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText(frMessage("securityKey.name")),
    ).toBeInTheDocument();
  });
});
