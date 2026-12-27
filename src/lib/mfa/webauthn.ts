/*
 * The security key or passkey (WebAuthn) second factor, over
 * supabase.auth.mfa.webauthn: registering one enrolls and verifies it in a
 * single browser ceremony, and answering a challenge asks the browser for it.
 * An enrolment abandoned halfway is swept before the next one.
 */
import { discardUnverifiedFactors } from "@/lib/mfa/factors";
import { getSupabase } from "@/lib/supabase";

export function canUseSecurityKeys(): boolean {
  return typeof window !== "undefined" && "PublicKeyCredential" in window;
}

export async function registerSecurityKey(friendlyName: string): Promise<void> {
  await discardUnverifiedFactors();

  const { error } = await getSupabase().auth.mfa.webauthn.register({
    friendlyName: friendlyName.trim(),
    webauthn: {},
  });

  if (error) throw error;
}

export async function authenticateWithSecurityKey(
  factorId: string,
): Promise<void> {
  const { error } = await getSupabase().auth.mfa.webauthn.authenticate({
    factorId,
    webauthn: {},
  });

  if (error) throw error;
}
