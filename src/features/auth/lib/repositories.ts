import { getSupabase } from "@/lib/supabase";

export async function reportCountry(
  userId: string,
  code: string,
): Promise<void> {
  const { error } = await getSupabase()
    .from("profiles")
    .update({ last_country: code })
    .eq("id", userId);

  if (error) throw error;
}
