import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ChallengeCard } from "@/features/auth/components/challenge-card";
import type { SecondFactor } from "@/lib/mfa/factors";
import { frMessage } from "@/test/intl";
import { renderWithAuth } from "@/test/render";

const listVerifiedFactors = vi.fn<() => Promise<SecondFactor[]>>();
const authenticateWithSecurityKey = vi.fn();
const verifyTotpChallenge = vi.fn();

vi.mock("@/lib/mfa/factors", () => ({
  listVerifiedFactors: () => listVerifiedFactors(),
}));
vi.mock("@/lib/mfa/webauthn", () => ({
  authenticateWithSecurityKey: (...args: unknown[]) =>
    authenticateWithSecurityKey(...args),
}));
vi.mock("@/lib/mfa/totp", () => ({
  verifyTotpChallenge: (...args: unknown[]) => verifyTotpChallenge(...args),
}));

function factor(fields: Partial<SecondFactor>): SecondFactor {
  return {
    id: "app",
    factor_type: "totp",
    status: "verified",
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
const PHONE = factor({
  id: "phone",
  factor_type: "webauthn",
  friendly_name: "Phone",
});

beforeEach(() => {
  authenticateWithSecurityKey.mockResolvedValue(undefined);
  verifyTotpChallenge.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the second-factor challenge", () => {
  it("asks for the security key of an account that has one", async () => {
    listVerifiedFactors.mockResolvedValue([KEY]);
    renderWithAuth(<ChallengeCard />);

    await userEvent.click(
      await screen.findByRole("button", {
        name: "Use your security key or passkey",
      }),
    );

    expect(authenticateWithSecurityKey).toHaveBeenCalledWith("key");
    expect(screen.queryByLabelText("Six-digit code")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /authenticator app instead/ }),
    ).not.toBeInTheDocument();
  });

  it("asks for the code of an account that only has an authenticator app", async () => {
    listVerifiedFactors.mockResolvedValue([APP]);
    renderWithAuth(<ChallengeCard />);

    await userEvent.type(
      await screen.findByLabelText("Six-digit code"),
      "123456",
    );
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));

    expect(verifyTotpChallenge).toHaveBeenCalledWith("app", "123456");
    expect(
      screen.queryByRole("button", { name: /security key/ }),
    ).not.toBeInTheDocument();
  });

  it("lets an account with both choose, starting with the key", async () => {
    listVerifiedFactors.mockResolvedValue([APP, KEY]);
    renderWithAuth(<ChallengeCard />);

    expect(
      await screen.findByText(
        "Use your security key or passkey to finish signing in.",
      ),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Use your authenticator app instead",
      }),
    );
    expect(screen.getByLabelText("Six-digit code")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Use a security key or passkey instead",
      }),
    );
    expect(
      screen.getByRole("button", { name: "Use your security key or passkey" }),
    ).toBeInTheDocument();
  });

  it("names each key when there are several", async () => {
    listVerifiedFactors.mockResolvedValue([KEY, PHONE]);
    renderWithAuth(<ChallengeCard />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Use Phone" }),
    );

    expect(authenticateWithSecurityKey).toHaveBeenCalledWith("phone");
    expect(screen.getByRole("button", { name: "Use YubiKey" })).toBeDisabled();
  });

  it("says why a key did not answer, and lets it try again", async () => {
    listVerifiedFactors.mockResolvedValue([KEY]);
    authenticateWithSecurityKey.mockRejectedValueOnce({
      code: "ERROR_CEREMONY_ABORTED",
    });
    renderWithAuth(<ChallengeCard />);

    const use = await screen.findByRole("button", {
      name: "Use your security key or passkey",
    });
    await userEvent.click(use);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your security key or passkey did not answer",
    );
    expect(use).toBeEnabled();
    await userEvent.click(use);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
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
    listVerifiedFactors.mockResolvedValue([APP, KEY]);
    renderWithAuth(<ChallengeCard />, {}, "fr");

    expect(
      await screen.findByRole("button", {
        name: frMessage("login.challenge.useKey"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: frMessage("login.challenge.useApp") }),
    ).toBeInTheDocument();
  });
});
