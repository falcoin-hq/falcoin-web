import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SettingsPage } from "@/features/settings/components/settings-page";
import { CURRENCIES, profile } from "@/test/fixtures";
import { renderWithAuth, session } from "@/test/render";
import { respond } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

const update = vi.fn();
const toastError = vi.fn();
const success = vi.fn();

vi.mock("@/lib/mfa/totp", () => ({
  startTotpEnrolment: vi.fn(() => new Promise(() => {})),
  confirmTotpEnrolment: vi.fn(),
}));
vi.mock("@/features/settings/lib/repositories", () => ({
  updateUsername: (...args: unknown[]) => update(...args),
  setBaseCurrency: vi.fn(),
  markMfaPrompted: vi.fn(async () => undefined),
  deleteOwnAccount: vi.fn(),
  eraseOwnData: vi.fn(),
}));
vi.mock("@/i18n/use-toast-error", () => ({
  useToastError: () => toastError,
}));
vi.mock("sonner", () => ({
  toast: { success: (...a: unknown[]) => success(...a) },
}));

beforeEach(() => {
  update.mockResolvedValue(undefined);
  respond("currencies", { data: CURRENCIES, error: null });
});

const card = (title: string) =>
  screen
    .getByText(title, { selector: "[data-slot=card-title]" })
    .closest("[data-slot=card]") as HTMLElement;

describe("the settings page", () => {
  it("waits for the account", () => {
    renderWithAuth(<SettingsPage />, { isLoading: true });
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
  });

  it("says so when the profile could not be read", () => {
    renderWithAuth(<SettingsPage />, { profile: null });
    expect(
      screen.getByText(
        "Your profile could not be loaded. Try signing in again.",
      ),
    ).toBeInTheDocument();
  });

  it("edits the username alone, with no name or role to change", async () => {
    const { auth } = renderWithAuth(<SettingsPage />);
    const profileCard = card("Profile");

    expect(within(profileCard).getAllByRole("textbox")).toHaveLength(1);
    expect(within(profileCard).queryByLabelText("Full name")).toBeNull();
    expect(within(profileCard).queryByLabelText("Phone")).toBeNull();
    expect(within(profileCard).queryByLabelText("Role")).toBeNull();

    const save = within(profileCard).getByRole("button", {
      name: "Save changes",
    });
    expect(save).toBeDisabled();

    const username = within(profileCard).getByLabelText("Username");
    await userEvent.clear(username);
    await userEvent.type(username, "Ada_L");
    await userEvent.click(save);

    await waitFor(() => expect(auth.refreshProfile).toHaveBeenCalled());
    expect(update).toHaveBeenCalledWith("user-1", { username: "Ada_L" });
    expect(success).toHaveBeenCalledWith("Profile updated");
  });

  it("reports a username that was refused", async () => {
    update.mockRejectedValueOnce({ code: "23505", message: "duplicate" });
    renderWithAuth(<SettingsPage />);
    const username = within(card("Profile")).getByLabelText("Username");

    await userEvent.type(username, "2");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("saveProfile", expect.anything()),
    );
  });

  it("offers the second factors of the account", async () => {
    renderWithAuth(<SettingsPage />);
    const security = card("Two-factor authentication");

    expect(security).toHaveTextContent(/a security key or a passkey/);
    expect(
      await within(security).findByRole("button", {
        name: "Add an authenticator app",
      }),
    ).toBeInTheDocument();
    expect(
      within(security).getByRole("button", {
        name: "Add a security key or passkey",
      }),
    ).toBeInTheDocument();
  });

  it("lets a member erase their data or delete their account", () => {
    renderWithAuth(<SettingsPage />);
    const danger = card("Danger zone");

    expect(danger).toHaveTextContent(
      /Clears your sign-in trace and what your sign-in method told us/,
    );
    expect(danger).not.toHaveTextContent(/phone|your name/i);
    expect(
      within(danger).getByRole("button", { name: "Erase my data" }),
    ).toBeInTheDocument();
    expect(
      within(danger).getByRole("button", { name: "Delete my account" }),
    ).toBeInTheDocument();
  });

  it("explains to a superadmin why the account cannot be deleted from here", () => {
    renderWithAuth(<SettingsPage />, {
      role: "superadmin",
      isSuperadmin: true,
      profile: profile({ role: "superadmin" }),
    });
    const danger = card("Danger zone");

    expect(danger).toHaveTextContent(
      /A superadmin account cannot be deleted from the app/,
    );
    expect(
      within(danger).queryByRole("button", { name: "Delete my account" }),
    ).not.toBeInTheDocument();
    expect(
      within(danger).getByRole("button", { name: "Erase my data" }),
    ).toBeInTheDocument();
  });

  it("lists the facts of the account", () => {
    renderWithAuth(<SettingsPage />, {
      profile: profile({
        auth_providers: ["email", "google"],
        last_seen_at: "2026-10-01T08:00:00Z",
      }),
    });
    const facts = card("Account");

    expect(facts).toHaveTextContent("ada@example.test");
    expect(facts).toHaveTextContent("Email, Google");
    expect(facts).toHaveTextContent(/Oct 01, 2026/);
  });

  it("names a sign-in method it does not know as it is, and skips the email of a wallet", () => {
    renderWithAuth(<SettingsPage />, {
      user: { ...session().user, email: "" },
      profile: profile({
        email: "",
        auth_providers: ["web3", "github"],
      }),
    });
    const facts = card("Account");

    expect(facts).toHaveTextContent("Wallet, github");
    expect(facts).not.toHaveTextContent("Email confirmed");
  });

  it("fills the gaps in a profile that has not signed in yet", () => {
    renderWithAuth(<SettingsPage />, {
      user: null,
      role: null,
      profile: profile({
        email: "profile@example.test",
        auth_providers: [],
        email_confirmed_at: null,
      }),
    });
    const facts = card("Account");

    expect(facts).toHaveTextContent("profile@example.test");
    expect(facts).toHaveTextContent("Not yet");
    expect(within(facts).getAllByText("—")).toHaveLength(2);
  });
});
