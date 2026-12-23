/*
 * Which way into Falcoin suits a person, from the two questions of the
 * sign-up funnel. The answers live in memory only and are never sent.
 */
import type { AuthMethod } from "@/lib/auth/providers";

export type Priority = "simplicity" | "privacy";

export type Answers = {
  priority: Priority | null;
  hasWallet: boolean | null;
};

export const NO_ANSWERS: Answers = { priority: null, hasWallet: null };

export function suggestedMethod({ priority, hasWallet }: Answers): AuthMethod {
  if (priority !== "privacy") return "google";
  return hasWallet ? "web3" : "email";
}

export const STEPS = [
  "welcome",
  "how",
  "questions",
  "method",
  "finish",
] as const;

export type Step = (typeof STEPS)[number];

export function nextStep(step: Step): Step {
  return STEPS[Math.min(STEPS.indexOf(step) + 1, STEPS.length - 1)];
}

export function previousStep(step: Step): Step {
  return STEPS[Math.max(STEPS.indexOf(step) - 1, 0)];
}
