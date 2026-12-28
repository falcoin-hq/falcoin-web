/*
 * The second factors of the signed-in account. The only one offered is an
 * authenticator app (TOTP); a factor of another type is never listed.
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

  return factors.filter(
    (factor) => factor.status === "verified" && factor.factor_type === "totp",
  );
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
