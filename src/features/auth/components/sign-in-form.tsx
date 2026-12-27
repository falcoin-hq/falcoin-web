"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LinkButton } from "@/features/auth/components/link-button";
import { writeLastAuthMethod } from "@/features/auth/lib/last-method";
import {
  type SignInFormValues,
  signInSchema,
} from "@/features/auth/lib/schemas";
import { signInWithPassword } from "@/features/auth/lib/session";
import { useToastError } from "@/i18n/use-toast-error";

export type SignInFormProps = { onForgotPassword: () => void };

export function SignInForm({
  onForgotPassword,
}: SignInFormProps): React.JSX.Element {
  const t = useTranslations("login");
  const toastError = useToastError();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  async function handleValid(values: SignInFormValues): Promise<void> {
    try {
      await signInWithPassword(values.email, values.password);
      writeLastAuthMethod("email");
    } catch (error) {
      toastError("signIn", error);
    }
  }

  return (
    <form onSubmit={handleSubmit(handleValid)} className="space-y-3" noValidate>
      <FormField
        label={t("email")}
        htmlFor="email"
        error={errors.email?.message}
      >
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
      </FormField>

      <FormField
        label={t("password")}
        htmlFor="password"
        error={errors.password?.message}
      >
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          {...register("password")}
        />
      </FormField>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
        {t("signIn")}
      </Button>

      <p className="text-center text-sm">
        <LinkButton onClick={onForgotPassword}>
          {t("forgotPassword")}
        </LinkButton>
      </p>
    </form>
  );
}
