import { describe, expect, it } from "vitest";

import {
  nextStep,
  NO_ANSWERS,
  previousStep,
  suggestedMethod,
} from "@/features/auth/lib/sign-up-steps";

describe("suggestedMethod", () => {
  it("suggests Google to someone who wants it simple, or did not say", () => {
    expect(suggestedMethod(NO_ANSWERS)).toBe("google");
    expect(suggestedMethod({ priority: "simplicity", hasWallet: true })).toBe(
      "google",
    );
  });

  it("suggests a wallet for maximum privacy, to someone who has one", () => {
    expect(suggestedMethod({ priority: "privacy", hasWallet: true })).toBe(
      "web3",
    );
  });

  it("suggests an email, ideally an alias, for privacy without a wallet", () => {
    expect(suggestedMethod({ priority: "privacy", hasWallet: false })).toBe(
      "email",
    );
    expect(suggestedMethod({ priority: "privacy", hasWallet: null })).toBe(
      "email",
    );
  });
});

describe("the steps of the funnel", () => {
  it("move forward and back, and stop at both ends", () => {
    expect(nextStep("welcome")).toBe("how");
    expect(nextStep("method")).toBe("finish");
    expect(nextStep("finish")).toBe("finish");
    expect(previousStep("how")).toBe("welcome");
    expect(previousStep("welcome")).toBe("welcome");
  });
});
