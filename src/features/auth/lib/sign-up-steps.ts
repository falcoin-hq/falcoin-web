/*
 * The steps of the sign-up funnel, and which way into Falcoin suits a person
 * from its two questions. The answers live in memory only and are never sent.
 */
import type { AuthMethod } from "@/lib/auth-methods";

type Priority = "simplicity" | "privacy";

export type Answers = {
  priority: Priority | null;
  hasWallet: boolean | null;
};

export const NO_ANSWERS: Answers = { priority: null, hasWallet: null };

export const STEPS = [
  "welcome",
  "how",
  "questions",
  "method",
  "finish",
] as const;

export type Step = (typeof STEPS)[number];

export function suggestedMethod({ priority, hasWallet }: Answers): AuthMethod {
  if (priority !== "privacy") return "google";
  return hasWallet ? "web3" : "email";
}

const NEXT_STEP: Record<Step, Step> = {
  welcome: "how",
  how: "questions",
  questions: "method",
  method: "finish",
  finish: "finish",
};

const PREVIOUS_STEP: Record<Step, Step> = {
  welcome: "welcome",
  how: "welcome",
  questions: "how",
  method: "questions",
  finish: "method",
};

export function nextStep(step: Step): Step {
  return NEXT_STEP[step];
}

export function previousStep(step: Step): Step {
  return PREVIOUS_STEP[step];
}
