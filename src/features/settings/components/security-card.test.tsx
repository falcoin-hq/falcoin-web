import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SecurityCard } from "@/features/settings/components/security-card";
import type { SecondFactor } from "@/lib/mfa/factors";
import { frMessage } from "@/test/intl";
import { renderWithAuth } from "@/test/render";

const listVerifiedFactors = vi.fn<() => Promise<SecondFactor[]>>();
const removeFactor = vi.fn();
const registerSecurityKey = vi.fn();
const toastError = vi.fn();
const success = vi.fn();

vi.mock("@/lib/mfa/factors", () => ({
  listVerifiedFactors: () => listVerifiedFactors(),
  removeFactor: (...args: unknown[]) => removeFactor(...args),
}));
vi.mock("@/lib/mfa/webauthn", () => ({
  canUseSecurityKeys: () => true,
  registerSecurityKey: (...args: unknown[]) => registerSecurityKey(...args),
}));
vi.mock("@/lib/mfa/totp", () => ({
  startTotpEnrolment: () => new Promise(() => undefined),
  confirmTotpEnrolment: vi.fn(),
}));
vi.mock("@/features/settings/lib/repositories", () => ({
  markMfaPrompted: vi.fn(async () => undefined),
}));
vi.mock("@/i18n/use-toast-error", () => ({
  useToastError: () => toastError,
}));
vi.mock("sonner", () => ({
  toast: { success: (...a: unknown[]) => success(...a) },
}));

function factor(fields: Partial<SecondFactor>): SecondFactor {
  return {
    id: "app",
    factor_type: "totp",
    status: "verified",
    friendly_name: "Authenticator app · 2026-09-26T12:00:00.000Z 0a1b2c3d",
    created_at: "2026-09-26T12:00:00.000Z",
    updated_at: "2026-09-26T12:00:00.000Z",
    ...fields,
  };
}

const APP = factor({});
const KEY = factor({
  id: "key",
  factor_type: "webauthn",
  friendly_name: "YubiKey",
});

beforeEach(() => {
  listVerifiedFactors.mockResolvedValue([]);
  removeFactor.mockResolvedValue(undefined);
  registerSecurityKey.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the security card", () => {
  it("says two-factor is off and offers both kinds of second factor", async () => {
    renderWithAuth(<SecurityCard />);

    expect(
      await screen.findByRole("button", { name: "Add an authenticator app" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add a security key or passkey" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("On")).not.toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("lists the app and the keys, naming a key by the name it was given", async () => {
    listVerifiedFactors.mockResolvedValue([APP, KEY]);
    renderWithAuth(<SecurityCard />);

    const list = await screen.findByRole("list", {
      name: "Your second factors",
    });
    const [app, key] = within(list).getAllByRole("listitem");
    expect(app).toHaveTextContent("Authenticator app");
    expect(app).not.toHaveTextContent("0a1b2c3d");
    expect(key).toHaveTextContent("YubiKey");
    expect(key).toHaveTextContent("Security key or passkey");
    expect(screen.getByText("On")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Replace authenticator" }),
    ).toBeInTheDocument();
  });

  it("names an unnamed key by its kind", async () => {
    listVerifiedFactors.mockResolvedValue([
      factor({ id: "key", factor_type: "webauthn", friendly_name: "" }),
    ]);
    renderWithAuth(<SecurityCard />);

    expect(
      await screen.findByRole("button", {
        name: "Remove Security key or passkey",
      }),
    ).toBeInTheDocument();
  });

  it("removes a factor once confirmed, then reloads the list and the profile", async () => {
    listVerifiedFactors.mockResolvedValue([APP, KEY]);
    const { auth } = renderWithAuth(<SecurityCard />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Remove YubiKey" }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("YubiKey will no longer be accepted");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Remove" }),
    );

    await waitFor(() => expect(removeFactor).toHaveBeenCalledWith("key"));
    expect(success).toHaveBeenCalledWith("Second factor removed");
    expect(auth.refreshProfile).toHaveBeenCalled();
    expect(listVerifiedFactors).toHaveBeenCalledTimes(2);
  });

  it("reports a factor that would not go, and keeps it", async () => {
    listVerifiedFactors.mockResolvedValue([KEY]);
    removeFactor.mockRejectedValueOnce(new Error("refused"));
    renderWithAuth(<SecurityCard />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Remove YubiKey" }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Remove" }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "removeFactor",
        expect.any(Error),
      ),
    );
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Remove" }),
    ).toBeEnabled();
  });

  it("says why the factors could not be read, and tries again on request", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    listVerifiedFactors
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce([APP]);
    renderWithAuth(<SecurityCard />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The service could not be reached.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("list", { name: "Your second factors" }),
    ).toBeInTheDocument();
  });

  it("opens the authenticator setup, and reloads the factors once it is closed", async () => {
    const { auth } = renderWithAuth(<SecurityCard />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Add an authenticator app" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Set up two-factor" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(listVerifiedFactors).toHaveBeenCalledTimes(2));
    expect(auth.refreshProfile).toHaveBeenCalled();
  });

  it("adds a security key, and reloads the factors", async () => {
    renderWithAuth(<SecurityCard />);

    await userEvent.click(
      await screen.findByRole("button", {
        name: "Add a security key or passkey",
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Name"), "YubiKey");
    await userEvent.click(within(dialog).getByRole("button", { name: "Add" }));

    await waitFor(() =>
      expect(registerSecurityKey).toHaveBeenCalledWith("YubiKey"),
    );
    expect(success).toHaveBeenCalledWith("Security key or passkey added");
    await waitFor(() => expect(listVerifiedFactors).toHaveBeenCalledTimes(2));
  });

  it("speaks French when the language is French", async () => {
    listVerifiedFactors.mockResolvedValue([KEY]);
    renderWithAuth(<SecurityCard />, {}, "fr");

    expect(
      await screen.findByRole("list", {
        name: frMessage("settings.security.factors"),
      }),
    ).toHaveTextContent(frMessage("settings.security.kinds.webauthn"));
    expect(
      screen.getByRole("button", {
        name: frMessage("settings.security.setUp"),
      }),
    ).toBeInTheDocument();
  });
});
