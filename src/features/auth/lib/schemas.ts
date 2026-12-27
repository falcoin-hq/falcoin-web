/*
 * The sign-in and password forms. Every message is a key of the "validation"
 * messages, translated by FormField.
 */
import { z } from "@/lib/zod";

const passwordSchema = z
  .string()
  .min(8, "passwordTooShort")
  .max(72, "passwordTooLong");

export const signInSchema = z.object({
  email: z.email("emailInvalid"),
  password: z.string().min(1, "passwordRequired"),
});

export type SignInFormValues = z.infer<typeof signInSchema>;

export const emailSchema = z.object({
  email: z.email("emailInvalid"),
});

export type EmailFormValues = z.infer<typeof emailSchema>;

export const newPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmation: z.string(),
  })
  .refine((values) => values.password === values.confirmation, {
    path: ["confirmation"],
    message: "passwordsDiffer",
  });

export type NewPasswordFormValues = z.infer<typeof newPasswordSchema>;
