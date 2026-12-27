"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FunnelHeading } from "@/features/auth/components/funnel-heading";
import { SignUpLinkSent } from "@/features/auth/components/sign-up-link-sent";
import { writeLastAuthMethod } from "@/features/auth/lib/last-method";
import { type EmailFormValues, emailSchema } from "@/features/auth/lib/schemas";
import { sendSignUpLink } from "@/features/auth/lib/session";
import { authCallbackUrl } from "@/features/auth/lib/site-url";
import { useLocale } from "@/i18n/use-locale";
import { useToastError } from "@/i18n/use-toast-error";
import { PASSWORD_STEP_PATH } from "@/lib/paths";

export function EmailSignUp(): React.JSX.Element {
  const t = useTranslations("start.finish.email");
  const toastError = useToastError();
  const { locale } = useLocale();
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  async function handleValid(values: EmailFormValues): Promise<void> {
    const email = values.email.trim();
    try {
      await sendSignUpLink({
        email,
        locale,
        redirectTo: authCallbackUrl(PASSWORD_STEP_PATH),
      });
    } catch (error) {
      toastError("sendEmail", error);
      return;
    }

    writeLastAuthMethod("email");
    setSentTo(email);
  }

  if (sentTo) return <SignUpLinkSent email={sentTo} />;

  return (
    <>
      <FunnelHeading title={t("title")} lead={t("lead")} />
      <p className="rounded-lg border p-3 text-sm text-muted-foreground">
        {t("alias")}
      </p>
      <form
        onSubmit={handleSubmit(handleValid)}
        className="space-y-3"
        noValidate
      >
        <FormField
          label={t("label")}
          htmlFor="start-email"
          error={errors.email?.message}
        >
          <Input
            id="start-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </FormField>
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
          {t("send")}
        </Button>
      </form>
    </>
  );
}
