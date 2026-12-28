/*
 * The session and the first-factor ways in, over supabase.auth: restoring
 * and following the session, signing out, signing in or up with an email, and
 * signing in with a passkey.
 */
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";

import type { Locale } from "@/i18n/locales";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export type RestoredSession = { session: Session | null; error: unknown };

export type SignUpLink = { email: string; locale: Locale; redirectTo: string };

export function isAuthConfigured(): boolean {
  return isSupabaseConfigured();
}

export async function restoreSession(): Promise<RestoredSession> {
  const { data, error } = await getSupabase().auth.getSession();
  return { session: data.session, error };
}

export function followSession(
  listener: (event: AuthChangeEvent, session: Session | null) => void,
): () => void {
  const { data } = getSupabase().auth.onAuthStateChange(listener);
  return () => data.subscription.unsubscribe();
}

export async function endSession(): Promise<void> {
  const { error } = await getSupabase().auth.signOut();
  if (error) throw error;
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<void> {
  const { error } = await getSupabase().auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
}

export async function signInWithPasskey(): Promise<void> {
  const { error } = await getSupabase().auth.signInWithPasskey();
  if (error) throw error;
}

export async function sendPasswordReset(
  email: string,
  redirectTo: string,
): Promise<void> {
  const { error } = await getSupabase().auth.resetPasswordForEmail(
    email.trim(),
    { redirectTo },
  );
  if (error) throw error;
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await getSupabase().auth.updateUser({ password });
  if (error) throw error;
}

export async function signInWithGoogle(redirectTo: string): Promise<void> {
  const { error } = await getSupabase().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, queryParams: { prompt: "select_account" } },
  });
  if (error) throw error;
}

export async function sendSignUpLink({
  email,
  locale,
  redirectTo,
}: SignUpLink): Promise<void> {
  const { error } = await getSupabase().auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: redirectTo,
      data: { locale },
    },
  });
  if (error) throw error;
}
