/*
 * The last step of an email sign-up, reached from the link in the email: the
 * account exists and is signed in, and the person chooses the password they
 * will sign in with from now on. Skipping it is harmless, since the login
 * page can set one later.
 */
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { FormField } from "@/components/form/form-field";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToastError } from "@/i18n/use-error-messages";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/lib/schemas";
import { getSupabase } from "@/lib/supabase";

export const HOME_PATH = "/home/";
export const START_PATH = "/start/";

export default function ChoosePasswordPage() {
  const router = useRouter();
  const t = useTranslations("start.password");
  const toastError = useToastError();
  const { session, loading } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmation: "" },
  });

  React.useEffect(() => {
    if (!loading && !session) router.replace(START_PATH);
  }, [loading, session, router]);

  if (loading || !session) return <Spinner />;

  async function onSubmit(values: ResetPasswordFormValues) {
    const { error } = await getSupabase().auth.updateUser({
      password: values.password,
    });

    if (error) {
      toastError("setPassword", error);
      return;
    }

    toast.success(t("saved"));
    router.replace(HOME_PATH);
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between gap-4 px-4 py-3">
        <span className="font-heading text-sm font-semibold tracking-tight">
          Falcoin
        </span>
        <LanguageSwitcher />
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-6 px-4 pb-16">
        <div className="space-y-2">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            {t("title")}
          </h1>
          <p className="text-muted-foreground">{t("lead")}</p>
        </div>

        <p className="rounded-lg border p-3 text-sm text-muted-foreground">
          {t("onlySignsIn")}
        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-3"
          noValidate
        >
          <FormField
            label={t("password")}
            htmlFor="start-password"
            error={errors.password?.message}
            hint={t("hint")}
          >
            <Input
              id="start-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
          </FormField>
          <FormField
            label={t("confirm")}
            htmlFor="start-password-confirm"
            error={errors.confirmation?.message}
          >
            <Input
              id="start-password-confirm"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmation)}
              {...register("confirmation")}
            />
          </FormField>
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
            {t("save")}
          </Button>
        </form>

        <p className="text-center text-sm">
          <Link
            href={HOME_PATH}
            className="text-muted-foreground underline underline-offset-4"
          >
            {t("later")}
          </Link>
        </p>
      </main>
    </div>
  );
}
