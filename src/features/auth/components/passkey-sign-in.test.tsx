import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PasskeySignIn } from "@/features/auth/components/passkey-sign-in";
import { frMessage } from "@/test/intl";
import { renderWithAuth } from "@/test/render";
import { fakeSupabase } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("sonner", () => ({ toast }));

const signedOut = { session: null, user: null, profile: null };

function refuseWith(error: unknown): void {
  fakeSupabase.auth.signInWithPasskey.mockResolvedValueOnce({
    data: null,
    error,
  });
}

beforeEach(() => {
  vi.stubGlobal("PublicKeyCredential", class {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("signing in with a passkey", () => {
  it("asks the browser for a passkey, and remembers the method", async () => {
    renderWithAuth(<PasskeySignIn />, signedOut);

    await userEvent.click(
      screen.getByRole("button", { name: "Sign in with a passkey" }),
    );

    await waitFor(() =>
      expect(window.localStorage.getItem("app.last_auth_method")).toBe(
        "passkey",
      ),
    );
    expect(fakeSupabase.auth.signInWithPasskey).toHaveBeenCalledTimes(1);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("says nothing when the person closes the browser's prompt", async () => {
    refuseWith({
      name: "NotAllowedError",
      code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY",
    });
    renderWithAuth(<PasskeySignIn />, signedOut);

    const button = screen.getByRole("button", {
      name: "Sign in with a passkey",
    });
    await userEvent.click(button);

    await waitFor(() => expect(button).toBeEnabled());
    expect(toast.error).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(window.localStorage.getItem("app.last_auth_method")).toBeNull();
  });

  it("says when the passkey belongs to no account", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    refuseWith({ code: "webauthn_credential_not_found", status: 404 });
    renderWithAuth(<PasskeySignIn />, signedOut);

    await userEvent.click(
      screen.getByRole("button", { name: "Sign in with a passkey" }),
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Sign in failed", {
        description:
          "This passkey does not open any Falcoin account. Sign in another way, then add it in your settings.",
      }),
    );
    expect(
      screen.getByRole("button", { name: "Sign in with a passkey" }),
    ).toBeEnabled();
  });

  it("explains that this page cannot use passkeys, without asking the server", async () => {
    vi.unstubAllGlobals();
    renderWithAuth(<PasskeySignIn />, signedOut);

    await userEvent.click(
      screen.getByRole("button", { name: "Sign in with a passkey" }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Passkeys are not available on this page",
    );
    expect(fakeSupabase.auth.signInWithPasskey).not.toHaveBeenCalled();
  });

  it("speaks French when the language is French", async () => {
    vi.unstubAllGlobals();
    renderWithAuth(<PasskeySignIn />, signedOut, "fr");

    await userEvent.click(
      screen.getByRole("button", { name: frMessage("auth.passkey.continue") }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      frMessage("auth.passkey.unavailable"),
    );
  });
});
