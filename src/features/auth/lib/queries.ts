import { type Profile, PROFILE_COLUMNS, profileRowSchema } from "@/lib/profile";
import { getSupabase } from "@/lib/supabase";

export async function fetchOwnProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await getSupabase()
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  return data === null ? null : profileRowSchema.parse(data);
}
