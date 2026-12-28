/*
 * The settings forms. Every message is a key of the "validation" messages,
 * translated by FormField.
 */
import { z } from "@/lib/zod";

export const profileFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "usernameTooShort")
    .max(30, "usernameTooLong")
    .regex(/^[A-Za-z0-9_]+$/, "usernameCharacters"),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const preferencesSchema = z.object({
  base_currency_id: z.string().min(1, "currencyRequired"),
});

export type PreferencesFormValues = z.infer<typeof preferencesSchema>;

export const passkeyNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "passkeyNameRequired")
    .max(60, "passkeyNameTooLong"),
});

export type PasskeyNameFormValues = z.infer<typeof passkeyNameSchema>;
