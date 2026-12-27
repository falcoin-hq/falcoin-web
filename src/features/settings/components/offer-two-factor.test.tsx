import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OfferTwoFactor } from "@/features/settings/components/offer-two-factor";
import { profile } from "@/test/fixtures";
import { renderWithAuth } from "@/test/render";

vi.mock("@/features/settings/components/two-factor-dialog", () => ({
  TwoFactorDialog: ({
    isOpen,
    isWelcome,
    onOpenChange,
  }: {
    isOpen: boolean;
    isWelcome?: boolean;
    onOpenChange: (isOpen: boolean) => void;
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={isWelcome ? "welcome" : "setup"}>
        <button type="button" onClick={() => onOpenChange(true)}>
          Keep open
        </button>
        <button type="button" onClick={() => onOpenChange(false)}>
          Close
        </button>
      </div>
    ) : null,
}));

describe("the two-factor offer", () => {
  it("is made once to a new account without a factor", () => {
    renderWithAuth(<OfferTwoFactor />, {
      profile: profile({ mfa_prompted_at: null }),
    });
    expect(screen.getByRole("dialog", { name: "welcome" })).toBeInTheDocument();
  });

  it("is not made again once answered", () => {
    renderWithAuth(<OfferTwoFactor />, { profile: profile() });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is not made to an account that already has a factor", () => {
    renderWithAuth(<OfferTwoFactor />, {
      profile: profile({ mfa_prompted_at: null, mfa_enabled: true }),
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("waits for the session and the profile", () => {
    renderWithAuth(<OfferTwoFactor />, {
      isLoading: true,
      profile: profile({ mfa_prompted_at: null }),
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    renderWithAuth(<OfferTwoFactor />, { profile: null });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not reopen underneath the person who declined it", async () => {
    renderWithAuth(<OfferTwoFactor />, {
      profile: profile({ mfa_prompted_at: null }),
    });

    screen.getByRole("button", { name: "Keep open" }).click();
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    screen.getByRole("button", { name: "Close" }).click();
    await vi.waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });
});
