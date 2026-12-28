import type { EthereumWallet } from "@supabase/supabase-js";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LoginPage } from "@/features/auth/components/login-page";
import type { DiscoveredWallet } from "@/features/auth/lib/wallet";
import type { AuthCallbackError } from "@/lib/auth-callback";
import { HOME_PATH } from "@/lib/paths";
import { frMessage } from "@/test/intl";
import { router } from "@/test/navigation";
import { renderWithAuth, setLocale } from "@/test/render";
import { fakeSupabase } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);
vi.mock(
  "next/navigation",
  async () => (await import("@/test/navigation")).navigationModule,
);

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
const verifyChallenge = vi.fn();
const TOTP_FACTOR = { id: "app", factor_type: "totp", status: "verified" };
const wallets = vi.hoisted(() => ({
  found: [] as DiscoveredWallet[],
  signInWithWallet: vi.fn(),
}));
let rejection: AuthCallbackError | null = null;

vi.mock("sonner", () => ({ toast }));
vi.mock("@/lib/mfa/totp", () => ({
  verifyTotpChallenge: (...args: unknown[]) => verifyChallenge(...args),
}));
vi.mock("@/lib/mfa/factors", () => ({
  listVerifiedFactors: async () => [TOTP_FACTOR],
}));
vi.mock("@/lib/auth-callback", () => ({
  getAuthCallbackError: () => rejection,
}));
vi.mock("@/features/auth/lib/wallet", () => ({
  discoverWallets: async () => wallets.found,
  signInWithWallet: (...args: unknown[]) => wallets.signInWithWallet(...args),
}));

const signedOut = { session: null, user: null, profile: null };

function wallet(name: string, icon = ""): DiscoveredWallet {
  return {
    info: { uuid: name, name, icon },
    provider: { request: vi.fn() } as unknown as EthereumWallet,
  };
}

beforeEach(() => {
  verifyChallenge.mockResolvedValue(undefined);
  wallets.signInWithWallet.mockResolvedValue(undefined);
});

afterEach(() => {
  rejection = null;
  wallets.found = [];
});

async function fill(label: string, value: string) {
  await userEvent.type(screen.getByLabelText(label), value);
}

describe("the login page, around the session", () => {
  it("sends a signed-in session home", () => {
    renderWithAuth(<LoginPage />);

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(router.replace).toHaveBeenCalledWith(HOME_PATH);
  });

  it("waits while the session is restored", () => {
    renderWithAuth(<LoginPage />, { ...signedOut, isLoading: true });

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("explains a missing configuration instead of the forms", () => {
    renderWithAuth(<LoginPage />, {
      ...signedOut,
      configError: "Supabase is not configured.",
    });

    expect(
      screen.getByText("This build is missing its configuration."),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
  });
});

describe("signing in", () => {
  it("offers Google, a wallet, a passkey, then email and password, and a way to sign up", () => {
    renderWithAuth(<LoginPage />, signedOut);

    expect(screen.getByText("Sign in to continue.")).toBeInTheDocument();
    const buttons = screen.getAllByRole("button").map((b) => b.textContent);
    expect(buttons[0]).toBe("Continue with Google");
    expect(buttons[1]).toBe("Continue with a wallet");
    expect(buttons[2]).toBe("Sign in with a passkey");
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Create one" }).getAttribute("href"),
    ).toMatch(/^\/start\/?$/);
  });

  it("speaks French when the language is French, and switches on request", async () => {
    renderWithAuth(<LoginPage />, signedOut, "fr");

    expect(
      screen.getByText(frMessage("login.description")),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: frMessage("auth.google.continue") }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "English" }));
    expect(setLocale).toHaveBeenCalledWith("en");
  });

  it("signs in with a password, and remembers the method", async () => {
    renderWithAuth(<LoginPage />, signedOut);
    await fill("Email", " ada@example.test ");
    await fill("Password", "correct horse");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() =>
      expect(fakeSupabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: "ada@example.test",
        password: "correct horse",
      }),
    );
    expect(window.localStorage.getItem("app.last_auth_method")).toBe("email");
  });

  it("refuses an empty form before asking the server", async () => {
    renderWithAuth(<LoginPage />, signedOut);
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(fakeSupabase.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("reports wrong credentials in words a person can act on", async () => {
    fakeSupabase.auth.signInWithPassword.mockResolvedValue({
      data: null,
      error: { code: "invalid_credentials", message: "Invalid login" },
    });
    renderWithAuth(<LoginPage />, signedOut);
    await fill("Email", "ada@example.test");
    await fill("Password", "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Sign in failed", {
        description: "Wrong email or password.",
      }),
    );
    expect(window.localStorage.getItem("app.last_auth_method")).toBeNull();
  });

  it("leaves for Google, asking which account to use", async () => {
    renderWithAuth(<LoginPage />, signedOut);
    await userEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(fakeSupabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/login/`,
        queryParams: { prompt: "select_account" },
      },
    });
    expect(window.localStorage.getItem("app.last_auth_method")).toBe("google");
  });

  it("lets the Google button be used again after a failure", async () => {
    fakeSupabase.auth.signInWithOAuth.mockResolvedValue({
      data: null,
      error: { code: "over_request_rate_limit" },
    });
    renderWithAuth(<LoginPage />, signedOut);
    await userEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Sign in failed", {
        description: "Too many attempts. Wait a minute before trying again.",
      }),
    );
    expect(
      screen.getByRole("button", { name: "Continue with Google" }),
    ).toBeEnabled();
  });

  it("points out the method used last on this device", () => {
    window.localStorage.setItem("app.last_auth_method", "web3");
    renderWithAuth(<LoginPage />, signedOut);

    expect(screen.getAllByText("Last used")).toHaveLength(1);
  });
});

describe("signing in with a wallet", () => {
  it("signs in with the only wallet found, with the translated statement", async () => {
    const metamask = wallet("MetaMask");
    wallets.found = [metamask];
    renderWithAuth(<LoginPage />, signedOut);

    await userEvent.click(
      screen.getByRole("button", { name: "Continue with a wallet" }),
    );

    await waitFor(() =>
      expect(wallets.signInWithWallet).toHaveBeenCalledWith(
        metamask.provider,
        "Sign in to Falcoin. This request does not trigger a blockchain transaction or cost any fee.",
      ),
    );
    expect(window.localStorage.getItem("app.last_auth_method")).toBe("web3");
  });

  it("lets the person choose when several wallets answer", async () => {
    const rabby = wallet("Rabby", "data:image/svg+xml,rabby");
    wallets.found = [wallet("MetaMask"), rabby];
    renderWithAuth(<LoginPage />, signedOut);

    await userEvent.click(
      screen.getByRole("button", { name: "Continue with a wallet" }),
    );
    expect(await screen.findByText("Choose a wallet")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Rabby" }));

    await waitFor(() =>
      expect(wallets.signInWithWallet).toHaveBeenCalledWith(
        rabby.provider,
        expect.any(String),
      ),
    );
  });

  it("explains what to install when the browser has no wallet, and searches again", async () => {
    renderWithAuth(<LoginPage />, signedOut);

    await userEvent.click(
      screen.getByRole("button", { name: "Continue with a wallet" }),
    );

    expect(
      await screen.findByText("No wallet found in this browser"),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Find a wallet" })).toHaveAttribute(
      "href",
      "https://ethereum.org/en/wallets/find-wallet/",
    );

    wallets.found = [wallet("MetaMask")];
    await userEvent.click(screen.getByRole("button", { name: "Search again" }));
    await waitFor(() => expect(wallets.signInWithWallet).toHaveBeenCalled());
  });

  it("says the wallet's signature was refused, and offers the button again", async () => {
    wallets.found = [wallet("MetaMask")];
    wallets.signInWithWallet.mockRejectedValue({
      code: "web3_signature_invalid",
    });
    renderWithAuth(<LoginPage />, signedOut);

    await userEvent.click(
      screen.getByRole("button", { name: "Continue with a wallet" }),
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Sign in failed", {
        description: "Your wallet's signature was not accepted. Try again.",
      }),
    );
    expect(
      screen.getByRole("button", { name: "Continue with a wallet" }),
    ).toBeEnabled();
  });

  it("asks to confirm in the wallet while it signs", async () => {
    wallets.found = [wallet("MetaMask")];
    wallets.signInWithWallet.mockReturnValue(new Promise(() => undefined));
    renderWithAuth(<LoginPage />, signedOut);

    await userEvent.click(
      screen.getByRole("button", { name: "Continue with a wallet" }),
    );

    expect(
      await screen.findByRole("button", { name: "Confirm in your wallet…" }),
    ).toBeDisabled();
  });
});

describe("a refused sign-in coming back on the URL", () => {
  it.each([
    ["access_denied", "Sign in cancelled"],
    ["user_banned", "Account blocked"],
    ["otp_expired", "That link has expired"],
  ])("explains %s", (code, title) => {
    rejection = { code, description: "server text that is never shown" };
    renderWithAuth(<LoginPage />, signedOut);

    expect(screen.getByRole("alert")).toHaveTextContent(title);
    expect(screen.getByRole("alert")).not.toHaveTextContent("server text");
  });

  it("gives the code of anything else, and never the server's words", () => {
    rejection = { code: "server_error", description: "Upstream down" };
    renderWithAuth(<LoginPage />, signedOut);

    expect(screen.getByRole("alert")).toHaveTextContent("Sign in failed");
    expect(screen.getByRole("alert")).toHaveTextContent("code server_error");
    expect(screen.getByRole("alert")).not.toHaveTextContent("Upstream down");
  });

  it("copes with a refusal that carries no code", () => {
    rejection = { code: null, description: null };
    renderWithAuth(<LoginPage />, signedOut);

    expect(screen.getByRole("alert")).toHaveTextContent("Sign in failed");
  });
});

describe("forgetting the password", () => {
  async function openForgot() {
    renderWithAuth(<LoginPage />, signedOut);
    await userEvent.click(
      screen.getByRole("button", { name: "Forgot your password?" }),
    );
    expect(
      screen.getByText("We will email you a link to set a new password."),
    ).toBeInTheDocument();
  }

  it("sends the link and says so either way", async () => {
    await openForgot();
    await fill("Email", " ada@example.test ");
    await userEvent.click(
      screen.getByRole("button", { name: "Send the link" }),
    );

    expect(await screen.findByRole("status")).toHaveTextContent(
      "If that address has an account",
    );
    expect(fakeSupabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      "ada@example.test",
      { redirectTo: `${window.location.origin}/login/` },
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Back to sign in" }),
    );
    expect(screen.getByText("Sign in to continue.")).toBeInTheDocument();
  });

  it("reports an email that could not be sent", async () => {
    fakeSupabase.auth.resetPasswordForEmail.mockResolvedValue({
      data: null,
      error: { code: "over_email_send_rate_limit" },
    });
    await openForgot();
    await fill("Email", "ada@example.test");
    await userEvent.click(
      screen.getByRole("button", { name: "Send the link" }),
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Could not send the email", {
        description: "Too many emails sent. Wait a minute before trying again.",
      }),
    );
  });

  it("goes back without sending anything", async () => {
    await openForgot();
    await userEvent.click(
      screen.getByRole("button", { name: "Back to sign in" }),
    );
    expect(fakeSupabase.auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });
});

describe("setting a new password after a reset link", () => {
  it("saves the new password and ends the recovery", async () => {
    const { auth } = renderWithAuth(<LoginPage />, {
      isPasswordRecovery: true,
    });
    await fill("New password", "correct horse");
    await fill("Confirm password", "correct horse");
    await userEvent.click(
      screen.getByRole("button", { name: "Save password" }),
    );

    await waitFor(() => expect(auth.endPasswordRecovery).toHaveBeenCalled());
    expect(fakeSupabase.auth.updateUser).toHaveBeenCalledWith({
      password: "correct horse",
    });
    expect(toast.success).toHaveBeenCalledWith("Password updated");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("refuses two passwords that differ", async () => {
    renderWithAuth(<LoginPage />, { isPasswordRecovery: true });
    await fill("New password", "correct horse");
    await fill("Confirm password", "correct hors");
    await userEvent.click(
      screen.getByRole("button", { name: "Save password" }),
    );

    expect(
      await screen.findByText("The two passwords do not match"),
    ).toBeInTheDocument();
  });

  it("reports a password the server refused, and lets the person out", async () => {
    fakeSupabase.auth.updateUser.mockResolvedValue({
      data: null,
      error: { code: "weak_password" },
    });
    const { auth } = renderWithAuth(<LoginPage />, {
      isPasswordRecovery: true,
    });
    await fill("New password", "correct horse");
    await fill("Confirm password", "correct horse");
    await userEvent.click(
      screen.getByRole("button", { name: "Save password" }),
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Could not set the new password",
        { description: "Choose a stronger password." },
      ),
    );
    expect(auth.endPasswordRecovery).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(auth.signOut).toHaveBeenCalled();
  });
});

describe("answering the second factor", () => {
  it("verifies the six digits", async () => {
    renderWithAuth(<LoginPage />, { isMfaChallengeRequired: true });

    expect(screen.getByText("Two-factor authentication")).toBeInTheDocument();
    const verify = await screen.findByRole("button", { name: "Verify" });
    expect(verify).toBeDisabled();

    await fill("Six-digit code", "123456");
    await userEvent.click(verify);

    expect(verifyChallenge).toHaveBeenCalledWith("app", "123456");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("cannot be submitted with fewer than six digits", async () => {
    renderWithAuth(<LoginPage />, { isMfaChallengeRequired: true });
    await screen.findByLabelText("Six-digit code");
    await fill("Six-digit code", "123{enter}");

    expect(screen.getByRole("button", { name: "Verify" })).toBeDisabled();
    expect(verifyChallenge).not.toHaveBeenCalled();
  });

  it("clears a refused code and says why, without the server's words", async () => {
    verifyChallenge.mockRejectedValueOnce({
      code: "mfa_verification_failed",
      message: "Invalid TOTP code",
    });
    renderWithAuth(<LoginPage />, { isMfaChallengeRequired: true });
    await screen.findByLabelText("Six-digit code");
    await fill("Six-digit code", "000000");
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That code was not accepted.",
    );
    expect(screen.getByLabelText("Six-digit code")).toHaveValue("");

    await fill("Six-digit code", "1");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("lets someone without their authenticator sign out", async () => {
    const { auth } = renderWithAuth(<LoginPage />, {
      isMfaChallengeRequired: true,
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Sign out and contact support" }),
    );
    expect(auth.signOut).toHaveBeenCalled();
  });
});
