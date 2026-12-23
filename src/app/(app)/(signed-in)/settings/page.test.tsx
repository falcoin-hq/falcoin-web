import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SettingsPage from "@/app/(app)/(signed-in)/settings/page";
import { CATALOG, profile } from "@/test/fixtures";
import { renderWithAuth, session } from "@/test/render";
import { respond } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

const disableTotp = vi.fn();
const update = vi.fn();
const toastError = vi.fn();
const success = vi.fn();

vi.mock("@/lib/mfa", () => ({
  disableTotp: () => disableTotp(),
  startEnrolment: vi.fn(() => new Promise(() => {})),
  confirmEnrolment: vi.fn(),
}));
vi.mock("@/lib/repositories", () => ({
  profilesRepository: {
    update: (...args: unknown[]) => update(...args),
    setBaseCurrency: vi.fn(),
    markMfaPrompted: vi.fn(async () => undefined),
    deleteOwnAccount: vi.fn(),
    eraseOwnData: vi.fn(),
  },
}));
vi.mock("@/i18n/use-error-messages", async (original) => ({
  ...(await original<typeof import("@/i18n/use-error-messages")>()),
  useToastError: () => toastError,
}));
vi.mock("sonner", () => ({
  toast: { success: (...a: unknown[]) => success(...a) },
}));

beforeEach(() => {
  disableTotp.mockResolvedValue(undefined);
  update.mockResolvedValue(undefined);
  respond("currencies", { data: CATALOG.currencies, error: null });
});

const card = (title: string) =>
  screen
    .getByText(title, { selector: "[data-slot=card-title]" })
    .closest("[data-slot=card]") as HTMLElement;

describe("the settings page", () => {
  it("waits for the account", () => {
    renderWithAuth(<SettingsPage />, { loading: true });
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

  it("offers two-factor to an account without it", async () => {
    renderWithAuth(<SettingsPage />);
    const security = card("Two-factor authentication");

    expect(security).toHaveTextContent(/It takes about a minute to set up/);
    await userEvent.click(
      within(security).getByRole("button", { name: "Set up two-factor" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Set up two-factor" }),
    ).toBeInTheDocument();
  });

  it("turns two-factor off, or replaces the authenticator", async () => {
    const { auth } = renderWithAuth(<SettingsPage />, {
      profile: profile({ mfa_enabled: true }),
    });
    const security = card("Two-factor authentication");
    expect(within(security).getByText("On")).toBeInTheDocument();

    await userEvent.click(
      within(security).getByRole("button", { name: "Turn off" }),
    );
    await waitFor(() => expect(auth.refreshProfile).toHaveBeenCalled());
    expect(success).toHaveBeenCalledWith("Two-factor turned off");

    await userEvent.click(
      within(security).getByRole("button", { name: "Replace authenticator" }),
    );
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("reports a factor that would not go", async () => {
    disableTotp.mockRejectedValueOnce(new Error("refused"));
    renderWithAuth(<SettingsPage />, {
      profile: profile({ mfa_enabled: true }),
    });

    await userEvent.click(screen.getByRole("button", { name: "Turn off" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "turnOffTwoFactor",
        expect.any(Error),
      ),
    );
    expect(screen.getByRole("button", { name: "Turn off" })).toBeEnabled();
  });

  it("lets a member erase their data or delete their account", () => {
    renderWithAuth(<SettingsPage />);
    const danger = card("Danger zone");

    expect(danger).toHaveTextContent(
      /Clears your sign-in trace, your tracked accounts and what your sign-in method told us/,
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
