import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ChallengeCard } from "@/features/auth/components/challenge-card";
import type { SecondFactor } from "@/lib/mfa/factors";
import { frMessage } from "@/test/intl";
import { renderWithAuth } from "@/test/render";

const listVerifiedFactors = vi.fn<() => Promise<SecondFactor[]>>();
const verifyTotpChallenge = vi.fn();

vi.mock("@/lib/mfa/factors", () => ({
  listVerifiedFactors: () => listVerifiedFactors(),
}));
vi.mock("@/lib/mfa/totp", () => ({
  verifyTotpChallenge: (...args: unknown[]) => verifyTotpChallenge(...args),
}));

const APP: SecondFactor = {
  id: "app",
  factor_type: "totp",
  status: "verified",
  created_at: "2026-09-26T12:00:00.000Z",
  updated_at: "2026-09-26T12:00:00.000Z",
};

beforeEach(() => {
  verifyTotpChallenge.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the second-factor challenge", () => {
  it("asks for the code of the authenticator app", async () => {
    listVerifiedFactors.mockResolvedValue([APP]);
    renderWithAuth(<ChallengeCard />);

    expect(
      await screen.findByText(
        "Open your authenticator app and enter the current code.",
      ),
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Six-digit code"), "123456");
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));

    expect(verifyTotpChallenge).toHaveBeenCalledWith("app", "123456");
  });

  it("sends a code once, however many times the form is submitted", async () => {
    listVerifiedFactors.mockResolvedValue([APP]);
    verifyTotpChallenge.mockReturnValue(new Promise(() => undefined));
    renderWithAuth(<ChallengeCard />);

    const field = await screen.findByLabelText("Six-digit code");
    await userEvent.type(field, "123456");
    fireEvent.submit(field);
    fireEvent.submit(field);

    expect(verifyTotpChallenge).toHaveBeenCalledTimes(1);
  });

  it("sends a new code after a refused one", async () => {
    listVerifiedFactors.mockResolvedValue([APP]);
    verifyTotpChallenge.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    renderWithAuth(<ChallengeCard />);

    const field = await screen.findByLabelText("Six-digit code");
    await userEvent.type(field, "123456");
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));
    await userEvent.type(field, "654321");
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));

    expect(verifyTotpChallenge).toHaveBeenLastCalledWith("app", "654321");
    expect(verifyTotpChallenge).toHaveBeenCalledTimes(2);
  });

  it("says why the factors could not be read, and tries again on request", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    listVerifiedFactors
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce([]);
    renderWithAuth(<ChallengeCard />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The service could not be reached.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No second factor could be found for this account.",
      ),
    );
  });

  it("speaks French when the language is French", async () => {
    listVerifiedFactors.mockResolvedValue([APP]);
    renderWithAuth(<ChallengeCard />, {}, "fr");

    expect(
      await screen.findByText(frMessage("login.challenge.description")),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: frMessage("login.challenge.verify") }),
    ).toBeInTheDocument();
  });
});
