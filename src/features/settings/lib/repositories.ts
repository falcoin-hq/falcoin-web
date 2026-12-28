/*
 * The writes of the settings. Anything needing a privileged key is an Edge
 * Function call: a static export has no server to hide one in. Adding a
 * passkey runs the whole browser ceremony; on an account with an
 * authenticator app, adding or deleting one needs the code answered first.
 */
import type {
  PasskeyNameFormValues,
  ProfileFormValues,
} from "@/features/settings/lib/schemas";
import { invokeFunction } from "@/lib/functions";
import { getSupabase } from "@/lib/supabase";
import { z } from "@/lib/zod";

async function updateOwnProfile(
  userId: string,
  changes: {
    username?: string;
    base_currency_id?: number;
    mfa_prompted_at?: string;
  },
): Promise<void> {
  const { error } = await getSupabase()
    .from("profiles")
    .update(changes)
    .eq("id", userId);

  if (error) throw error;
}

export async function updateUsername(
  userId: string,
  values: ProfileFormValues,
): Promise<void> {
  await updateOwnProfile(userId, { username: values.username.trim() });
}

export async function setBaseCurrency(
  userId: string,
  currencyId: number,
): Promise<void> {
  await updateOwnProfile(userId, { base_currency_id: currencyId });
}

export async function markMfaPrompted(userId: string): Promise<void> {
  await updateOwnProfile(userId, { mfa_prompted_at: new Date().toISOString() });
}

export async function deleteOwnAccount(username: string): Promise<void> {
  await invokeFunction({
    name: "delete-account",
    body: { username: username.trim() },
    schema: z.object({ user_id: z.string() }),
  });
}

export async function eraseOwnData(): Promise<void> {
  await invokeFunction({
    name: "erase-account-data",
    body: {},
    schema: z.object({ erased: z.literal(true) }),
  });
}

export async function addPasskey(): Promise<void> {
  const { error } = await getSupabase().auth.registerPasskey();
  if (error) throw error;
}

export async function renamePasskey(
  passkeyId: string,
  values: PasskeyNameFormValues,
): Promise<void> {
  const { error } = await getSupabase().auth.passkey.update({
    passkeyId,
    friendlyName: values.name.trim(),
  });
  if (error) throw error;
}

export async function deletePasskey(passkeyId: string): Promise<void> {
  const { error } = await getSupabase().auth.passkey.delete({ passkeyId });
  if (error) throw error;
}
