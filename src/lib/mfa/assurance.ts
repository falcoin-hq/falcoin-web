/*
 * Whether the session still owes its second factor: it signed in with a first
 * factor (aal1) on an account whose verified factors make aal2 reachable.
 */
import { getSupabase } from "@/lib/supabase";

export async function isSecondFactorRequired(): Promise<boolean> {
  const { data, error } =
    await getSupabase().auth.mfa.getAuthenticatorAssuranceLevel();

  if (error) throw error;

  return data.currentLevel === "aal1" && data.nextLevel === "aal2";
}
