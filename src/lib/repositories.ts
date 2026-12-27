/*
 * Every write the app makes. Anything needing a privileged key is an Edge
 * Function call: a static export has no server to hide one in.
 */
import { getSupabase } from "@/lib/supabase";
import type { ProfileFormValues } from "@/lib/schemas";

async function describeFunctionError(error: unknown): Promise<Error> {
  const context = (error as { context?: unknown }).context;

  if (context instanceof Response) {
    const body = await context
      .clone()
      .text()
      .catch(() => "");

    let payload: unknown = null;
    try {
      payload = body ? JSON.parse(body) : null;
    } catch {
      payload = null;
    }

    const message = (payload as { error?: unknown } | null)?.error;
    if (typeof message === "string") return new Error(message);

    console.error("[app] an Edge Function did not answer as expected:", {
      url: context.url,
      status: context.status,
      statusText: context.statusText,
      body: body.slice(0, 1000),
    });

    return new Error("The service is unavailable. Try again in a moment.");
  }

  return error instanceof Error ? error : new Error(String(error));
}

export const profilesRepository = {
  async setCountry(userId: string, code: string): Promise<void> {
    const { error } = await getSupabase()
      .from("profiles")
      .update({ last_country: code })
      .eq("id", userId);

    if (error) throw error;
  },

  async deleteOwnAccount(username: string): Promise<void> {
    const { error } = await getSupabase().functions.invoke("delete-account", {
      body: { username: username.trim() },
    });

    if (error) throw await describeFunctionError(error);
  },

  async eraseOwnData(): Promise<void> {
    const { error } = await getSupabase().functions.invoke(
      "erase-account-data",
      {
        body: {},
      },
    );

    if (error) throw await describeFunctionError(error);
  },

  async setBaseCurrency(userId: string, currencyId: number): Promise<void> {
    const { error } = await getSupabase()
      .from("profiles")
      .update({ base_currency_id: currencyId })
      .eq("id", userId);

    if (error) throw error;
  },

  async markMfaPrompted(userId: string): Promise<void> {
    const { error } = await getSupabase()
      .from("profiles")
      .update({ mfa_prompted_at: new Date().toISOString() })
      .eq("id", userId);

    if (error) throw error;
  },

  async update(id: string, values: ProfileFormValues): Promise<void> {
    const { error } = await getSupabase()
      .from("profiles")
      .update({
        username: values.username.trim(),
      })
      .eq("id", id);

    if (error) throw error;
  },
};
