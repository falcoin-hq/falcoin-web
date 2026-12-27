/*
 * The language saved on the account, so emails are sent in it and another
 * device opens in it. A failure is ignored: the language chosen on this
 * device still applies.
 */
import type { Locale } from "@/i18n/locales";
import { getSupabase } from "@/lib/supabase";

export async function saveAccountLocale(locale: Locale): Promise<void> {
  await getSupabase()
    .auth.updateUser({ data: { locale } })
    .catch(() => undefined);
}
