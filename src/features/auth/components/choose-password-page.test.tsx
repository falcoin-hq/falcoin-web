import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ChoosePasswordPage } from "@/features/auth/components/choose-password-page";
import { HOME_PATH, START_PATH } from "@/lib/paths";
import { frMessage } from "@/test/intl";
import { router } from "@/test/navigation";
import { renderWithAuth } from "@/test/render";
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
vi.mock("sonner", () => ({ toast }));

async function choose(password: string, confirmation = password) {
  await userEvent.type(screen.getByLabelText("Password"), password);
  await userEvent.type(screen.getByLabelText("Confirm password"), confirmation);
  await userEvent.click(
    screen.getByRole("button", { name: "Save my password" }),
  );
}

describe("choosing a password after the email link", () => {
  it("sends a visitor without a session back to the funnel", () => {
    renderWithAuth(<ChoosePasswordPage />, { session: null, user: null });

    expect(router.replace).toHaveBeenCalledWith(START_PATH);
  });

  it("waits for the session", () => {
    renderWithAuth(<ChoosePasswordPage />, { isLoading: true });

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("says the password only signs in, saves it, and goes home", async () => {
    renderWithAuth(<ChoosePasswordPage />);

    expect(screen.getByText(/only signs you in/)).toBeInTheDocument();
    await choose("correct horse");

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(HOME_PATH));
    expect(fakeSupabase.auth.updateUser).toHaveBeenCalledWith({
      password: "correct horse",
    });
    expect(toast.success).toHaveBeenCalledWith("Your password is set");
  });

  it("refuses a short password, or two that differ", async () => {
    renderWithAuth(<ChoosePasswordPage />);

    await choose("short", "other");

    expect(
      await screen.findByText("At least 8 characters"),
    ).toBeInTheDocument();
    expect(fakeSupabase.auth.updateUser).not.toHaveBeenCalled();
  });

  it("reports a password the server refused, and stays", async () => {
    fakeSupabase.auth.updateUser.mockResolvedValue({
      data: null,
      error: { code: "weak_password" },
    });
    renderWithAuth(<ChoosePasswordPage />);

    await choose("correct horse");

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Could not set the new password",
        { description: "Choose a stronger password." },
      ),
    );
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("lets the person do it later, in French too", () => {
    renderWithAuth(<ChoosePasswordPage />, {}, "fr");

    expect(
      screen
        .getByRole("link", { name: frMessage("start.password.later") })
        .getAttribute("href"),
    ).toMatch(/^\/home\/?$/);
  });
});
