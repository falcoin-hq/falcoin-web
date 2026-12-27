"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LinkButton } from "@/features/auth/components/link-button";
import { ResetLinkSent } from "@/features/auth/components/reset-link-sent";
import { type EmailFormValues, emailSchema } from "@/features/auth/lib/schemas";
import { sendPasswordReset } from "@/features/auth/lib/session";
import { authCallbackUrl } from "@/features/auth/lib/site-url";
import { useToastError } from "@/i18n/use-toast-error";

export type ForgotPasswordFormProps = { onBack: () => void };

export function ForgotPasswordForm({
  onBack,
}: ForgotPasswordFormProps): React.JSX.Element {
  const t = useTranslations("login");
  const toastError = useToastError();
  const [isSent, setIsSent] = React.useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  async function handleValid(values: EmailFormValues): Promise<void> {
    try {
      await sendPasswordReset(values.email, authCallbackUrl());
      setIsSent(true);
    } catch (error) {
      toastError("sendEmail", error);
    }
  }

  if (isSent) return <ResetLinkSent onBack={onBack} />;

  return (
    <form onSubmit={handleSubmit(handleValid)} className="space-y-3" noValidate>
      <FormField
        label={t("email")}
        htmlFor="recovery-email"
        error={errors.email?.message}
      >
        <Input
          id="recovery-email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
      </FormField>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
        {t("sendLink")}
      </Button>

      <p className="text-center text-sm">
        <LinkButton onClick={onBack}>{t("backToSignIn")}</LinkButton>
      </p>
    </form>
  );
}
