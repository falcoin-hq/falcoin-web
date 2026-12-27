/*
 * The last step of an email sign-up, reached from the link in the email: the
 * account exists and is signed in, and the person chooses the password they
 * will sign in with from now on. Skipping it is harmless, since the login
 * page can set one later.
 */
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FunnelHeading } from "@/features/auth/components/funnel-heading";
import { FunnelShell } from "@/features/auth/components/funnel-shell";
import { NewPasswordFields } from "@/features/auth/components/new-password-fields";
import {
  type NewPasswordFormValues,
  newPasswordSchema,
} from "@/features/auth/lib/schemas";
import { updatePassword } from "@/features/auth/lib/session";
import { useAuth } from "@/hooks/use-auth";
import { useToastError } from "@/i18n/use-toast-error";
import { HOME_PATH, START_PATH } from "@/lib/paths";

export function ChoosePasswordPage(): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("start.password");
  const toastError = useToastError();
  const { session, isLoading } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordFormValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirmation: "" },
  });

  React.useEffect(() => {
    if (!isLoading && !session) router.replace(START_PATH);
  }, [isLoading, session, router]);

  if (isLoading || !session) return <Spinner />;

  async function handleValid(values: NewPasswordFormValues): Promise<void> {
    try {
      await updatePassword(values.password);
    } catch (error) {
      toastError("setPassword", error);
      return;
    }

    toast.success(t("saved"));
    router.replace(HOME_PATH);
  }

  return (
    <FunnelShell>
      <FunnelHeading title={t("title")} lead={t("lead")} />

      <p className="rounded-lg border p-3 text-sm text-muted-foreground">
        {t("onlySignsIn")}
      </p>

      <form
        onSubmit={handleSubmit(handleValid)}
        className="space-y-3"
        noValidate
      >
        <NewPasswordFields
          idPrefix="start"
          labels={{
            password: t("password"),
            confirmation: t("confirm"),
            hint: t("hint"),
          }}
          register={register}
          errors={errors}
        />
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
    </FunnelShell>
  );
}
