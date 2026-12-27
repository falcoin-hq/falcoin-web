import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RequireAuth } from "@/features/auth/components/require-auth";
import { router } from "@/test/navigation";
import { renderWithAuth } from "@/test/render";

vi.mock(
  "next/navigation",
  async () => (await import("@/test/navigation")).navigationModule,
);

const guarded = <RequireAuth>secret dashboard</RequireAuth>;

describe("the auth guard", () => {
  it("lets a signed-in session through", () => {
    renderWithAuth(guarded);

    expect(screen.getByText("secret dashboard")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("waits while the session is being restored", () => {
    renderWithAuth(guarded, { isLoading: true, session: null });

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("sends a visitor without a session to the login screen", () => {
    renderWithAuth(guarded, { session: null, user: null });

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(router.replace).toHaveBeenCalledWith("/login/");
  });

  it("sends a password recovery to the login screen to set the password", () => {
    renderWithAuth(guarded, { isPasswordRecovery: true });

    expect(screen.queryByText("secret dashboard")).not.toBeInTheDocument();
    expect(router.replace).toHaveBeenCalledWith("/login/");
  });

  it("sends an unanswered second factor to the login screen", () => {
    renderWithAuth(guarded, { isMfaChallengeRequired: true });

    expect(screen.queryByText("secret dashboard")).not.toBeInTheDocument();
    expect(router.replace).toHaveBeenCalledWith("/login/");
  });

  it("explains a missing configuration rather than redirecting", () => {
    renderWithAuth(guarded, {
      session: null,
      configError: "Supabase is not configured.",
    });

    expect(
      screen.getByRole("heading", { name: "Configuration missing" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Supabase is not configured.")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
