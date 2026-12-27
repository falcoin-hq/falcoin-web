/*
 * The second factors of the signed-in account, of every type: an
 * authenticator app (TOTP) or a security key or passkey (WebAuthn).
 */
import type { Factor } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase";

export type SecondFactor = Factor;

async function listFactors(): Promise<Factor[]> {
  const { data, error } = await getSupabase().auth.mfa.listFactors();

  if (error) throw error;

  return data.all;
}

export async function listVerifiedFactors(): Promise<SecondFactor[]> {
  const factors = await listFactors();

  return factors.filter((factor) => factor.status === "verified");
}

export async function removeFactor(factorId: string): Promise<void> {
  const { error } = await getSupabase().auth.mfa.unenroll({ factorId });

  if (error) throw error;
}

export async function discardUnverifiedFactors(): Promise<void> {
  const factors = await listFactors();

  for (const factor of factors) {
    if (factor.status === "verified") continue;

    await getSupabase().auth.mfa.unenroll({ factorId: factor.id });
  }
}
