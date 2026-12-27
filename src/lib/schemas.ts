/*
 * Form schemas. Every message is a key of the "validation" messages,
 * translated by FormField.
 */
import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "usernameTooShort")
  .max(30, "usernameTooLong")
  .regex(/^[A-Za-z0-9_]+$/, "usernameCharacters");

export const passwordSchema = z
  .string()
  .min(8, "passwordTooShort")
  .max(72, "passwordTooLong");

export const signInSchema = z.object({
  email: z.email("emailInvalid"),
  password: z.string().min(1, "passwordRequired"),
});

export type SignInFormValues = z.infer<typeof signInSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email("emailInvalid"),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmation: z.string(),
  })
  .refine((values) => values.password === values.confirmation, {
    path: ["confirmation"],
    message: "passwordsDiffer",
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const profileSchema = z.object({
  username: usernameSchema,
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

export const preferencesSchema = z.object({
  base_currency_id: z.string().min(1, "currencyRequired"),
});

export type PreferencesFormValues = z.infer<typeof preferencesSchema>;
