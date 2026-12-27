/*
 * The three ways into Falcoin, in the order the sign-up funnel offers them.
 * Labels and descriptions are message keys under "auth.methods".
 */
import { z } from "@/lib/zod";

export const AUTH_METHODS = ["google", "web3", "email"] as const;

const authMethodSchema = z.enum(AUTH_METHODS);

export type AuthMethod = z.infer<typeof authMethodSchema>;

export const RECOMMENDED_METHOD: AuthMethod = "google";

export function isAuthMethod(value: unknown): value is AuthMethod {
  return authMethodSchema.safeParse(value).success;
}
