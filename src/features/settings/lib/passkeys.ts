/*
 * A passkey of the signed-in account, as Supabase Auth lists it: a name it may
 * lack, when it was added and when it last signed in.
 */
import { z } from "@/lib/zod";

export const passkeySchema = z.object({
  id: z.string(),
  friendly_name: z.string().nullish(),
  created_at: z.string(),
  last_used_at: z.string().nullish(),
});

export type Passkey = z.infer<typeof passkeySchema>;
