/*
 * The signed-in person's own profile row, as the app reads it: only the
 * columns it shows or acts on, parsed before use.
 */
import { APP_ROLES } from "@/lib/roles";
import { z } from "@/lib/zod";

export const PROFILE_COLUMNS =
  "id, username, email, role, auth_providers, base_currency_id, created_at, email_confirmed_at, last_seen_at, last_country, mfa_enabled, mfa_prompted_at";

export const profileRowSchema = z.object({
  id: z.string(),
  username: z.string(),
  email: z.string(),
  role: z.enum(APP_ROLES),
  auth_providers: z.array(z.string()),
  base_currency_id: z.number(),
  created_at: z.string(),
  email_confirmed_at: z.string().nullable(),
  last_seen_at: z.string().nullable(),
  last_country: z.string().nullable(),
  mfa_enabled: z.boolean(),
  mfa_prompted_at: z.string().nullable(),
});

export type Profile = z.infer<typeof profileRowSchema>;
