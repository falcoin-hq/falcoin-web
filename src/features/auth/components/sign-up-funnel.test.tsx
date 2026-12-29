import type { EthereumWallet } from "@supabase/supabase-js";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SignUpFunnel } from "@/features/auth/components/sign-up-funnel";
import type { DiscoveredWallet } from "@/features/auth/lib/wallet";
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
const wallets = vi.hoisted(() => ({
  found: [] as DiscoveredWallet[],
  signInWithWallet: vi.fn(),
}));

vi.mock("sonner", () => ({ toast }));
vi.mock("@/features/auth/lib/wallet", () => ({
  discoverWallets: async () => wallets.found,
  signInWithWallet: (...args: unknown[]) => wallets.signInWithWallet(...args),
}));

const signedOut = { session: null, user: null, profile: null };

const click = (name: string | RegExp) =>
  userEvent.click(screen.getByRole("button", { name }));

async function reachQuestions() {
  await click("Get started");
  await click("Continue");
}

async function reachMethods(priority?: string, wallet?: string) {
  await reachQuestions();
  if (priority) await click(new RegExp(`^${priority}`));
  if (wallet) await click(new RegExp(`^${wallet}`));
  await click("See my options");
}

const progress = () =>
  Number(screen.getByRole("progressbar").getAttribute("aria-valuenow"));

describe("the sign-up funnel", () => {
  it("sends a visitor who is already signed in home", () => {
    renderWithAuth(<SignUpFunnel />);

    expect(router.replace).toHaveBeenCalledWith(HOME_PATH);
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
  });

  it("waits for the session before showing anything", () => {
    renderWithAuth(<SignUpFunnel />, { ...signedOut, isLoading: true });

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("welcomes, offers a way to sign in instead, and moves on step by step", async () => {
    renderWithAuth(<SignUpFunnel />, signedOut);

    expect(
      screen.getByRole("heading", { name: "Welcome to Falcoin" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Sign in" }).getAttribute("href"),
    ).toMatch(/^\/login\/?$/);
    expect(progress()).toBe(1);
    expect(
      screen.queryByRole("button", { name: "Back" }),
    ).not.toBeInTheDocument();

    await click("Get started");
    expect(
      screen.getByRole("heading", { name: "How Falcoin protects you" }),
    ).toBeInTheDocument();
    expect(progress()).toBe(2);

    await click("Back");
    expect(progress()).toBe(1);
  });

  it("links to the security center and the privacy policy in the reader's language", async () => {
    renderWithAuth(<SignUpFunnel />, signedOut, "fr");
    await click(frMessage("start.welcome.next"));

    const [security, privacy] = screen.getAllByRole("link", {
      name: (name) =>
        name !== frMessage("start.signIn") &&
        name !== frMessage("docsLinks.documentation"),
    });
    expect(security).toHaveAttribute("href", "/fr/docs/security/");
    expect(privacy).toHaveAttribute("href", "/fr/docs/privacy/");
  });

  it("lets the language change at any step, keeping the step", async () => {
    renderWithAuth(<SignUpFunnel />, signedOut);
    await reachQuestions();

    await click("Français");

    expect(setLocale).toHaveBeenCalledWith("fr");
    expect(progress()).toBe(3);
  });

  it("recommends Google by default, and says what each method reveals", async () => {
    renderWithAuth(<SignUpFunnel />, signedOut);
    await reachMethods();

    const google = screen.getByRole("button", { name: /^Google/ });
    expect(google).toHaveTextContent("Recommended");
    expect(google).toHaveTextContent("Suggested for you");
    expect(screen.getByRole("button", { name: /^Wallet/ })).toHaveTextContent(
      "Recommended for maximum privacy",
    );
    expect(screen.getByRole("button", { name: /^Email/ })).toHaveTextContent(
      /Use an alias/,
    );
  });

  it("suggests a wallet to someone who wants privacy and has one", async () => {
    renderWithAuth(<SignUpFunnel />, signedOut);
    await reachMethods("Maximum privacy", "Yes");

    expect(screen.getByRole("button", { name: /^Wallet/ })).toHaveTextContent(
      "Suggested for you",
    );
    expect(
      screen.getByRole("button", { name: /^Google/ }),
    ).not.toHaveTextContent("Suggested for you");
  });

  it("suggests an email to someone who wants privacy without a wallet, and keeps the answers on the way back", async () => {
    renderWithAuth(<SignUpFunnel />, signedOut);
    await reachMethods("Maximum privacy", "No");

    expect(screen.getByRole("button", { name: /^Email/ })).toHaveTextContent(
      "Suggested for you",
    );

    await click("Back");
    expect(
      screen.getByRole("button", { name: /^Maximum privacy/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /^No/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText(/never sent or stored/)).toBeInTheDocument();
  });

  it("signs up with Google, coming back to the funnel", async () => {
    renderWithAuth(<SignUpFunnel />, signedOut);
    await reachMethods();
    await click(/^Google/);

    await click("Continue with Google");

    expect(fakeSupabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/start/`,
        queryParams: { prompt: "select_account" },
      },
    });
    expect(progress()).toBe(5);
  });

  it("warns about the main wallet before signing up with one", async () => {
    const metamask: DiscoveredWallet = {
      info: { uuid: "m", name: "MetaMask", icon: "" },
      provider: { request: vi.fn() } as unknown as EthereumWallet,
    };
    wallets.found = [metamask];
    wallets.signInWithWallet.mockResolvedValue(undefined);
    renderWithAuth(<SignUpFunnel />, signedOut);
    await reachMethods("Maximum privacy", "Yes");
    await click(/^Wallet/);

    expect(screen.getByText(/never your main one/)).toBeInTheDocument();
    await click("Continue with a wallet");

    await waitFor(() =>
      expect(wallets.signInWithWallet).toHaveBeenCalledWith(
        metamask.provider,
        expect.any(String),
      ),
    );
  });

  it("signs up with an email link in the chosen language, and says to check the inbox", async () => {
    renderWithAuth(<SignUpFunnel />, signedOut, "fr");
    await click(frMessage("start.welcome.next"));
    await click(frMessage("start.how.next"));
    await click(frMessage("start.questions.next"));
    await click(new RegExp(`^${frMessage("auth.methods.email.name")}`));

    expect(screen.getByText(/alias e-mail/)).toBeInTheDocument();
    await userEvent.type(
      screen.getByLabelText(frMessage("start.finish.email.label")),
      " ada@example.test ",
    );
    await click(frMessage("start.finish.email.send"));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "ada@example.test",
    );
    expect(fakeSupabase.auth.signInWithOtp).toHaveBeenCalledWith({
      email: "ada@example.test",
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${window.location.origin}/start/password/`,
        data: { locale: "fr" },
      },
    });
    expect(window.localStorage.getItem("app.last_auth_method")).toBe("email");
  });

  it("refuses a malformed address, and reports a link that could not be sent", async () => {
    fakeSupabase.auth.signInWithOtp.mockResolvedValue({
      data: null,
      error: { code: "over_email_send_rate_limit" },
    });
    renderWithAuth(<SignUpFunnel />, signedOut);
    await reachMethods();
    await click(/^Email/);

    await click("Send me the link");
    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(fakeSupabase.auth.signInWithOtp).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText("Email"), "ada@example.test");
    await click("Send me the link");

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Could not send the email", {
        description: "Too many emails sent. Wait a minute before trying again.",
      }),
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
