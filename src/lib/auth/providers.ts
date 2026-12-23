/*
 * The three ways into Falcoin, in the order the sign-up funnel offers them.
 * Labels and descriptions are message keys under "auth.methods".
 */
export const AUTH_METHODS = ["google", "web3", "email"] as const;

export type AuthMethod = (typeof AUTH_METHODS)[number];

export const RECOMMENDED_METHOD: AuthMethod = "google";

export function isAuthMethod(value: unknown): value is AuthMethod {
  return AUTH_METHODS.includes(value as AuthMethod);
}
