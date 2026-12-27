"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LinkButton } from "@/features/auth/components/link-button";
import { NewPasswordFields } from "@/features/auth/components/new-password-fields";
import { writeLastAuthMethod } from "@/features/auth/lib/last-method";
import {
  type NewPasswordFormValues,
  newPasswordSchema,
} from "@/features/auth/lib/schemas";
import { updatePassword } from "@/features/auth/lib/session";
import { useAuth } from "@/hooks/use-auth";
import { useToastError } from "@/i18n/use-toast-error";

export function ResetPasswordCard(): React.JSX.Element {
  const t = useTranslations("login");
  const toastError = useToastError();
  const { endPasswordRecovery, signOut } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordFormValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirmation: "" },
  });

  async function handleValid(values: NewPasswordFormValues): Promise<void> {
    try {
      await updatePassword(values.password);
    } catch (error) {
      toastError("setPassword", error);
      return;
    }

    writeLastAuthMethod("email");
    toast.success(t("passwordUpdated"));
    endPasswordRecovery();
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{t("resetTitle")}</CardTitle>
        <CardDescription>{t("resetDescription")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={handleSubmit(handleValid)}
          className="space-y-3"
          noValidate
        >
          <NewPasswordFields
            idPrefix="new"
            labels={{
              password: t("newPassword"),
              confirmation: t("confirmPassword"),
              hint: t("passwordHint"),
            }}
            register={register}
            errors={errors}
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
            {t("savePassword")}
          </Button>

          <p className="text-center text-sm">
            <LinkButton onClick={() => void signOut()}>
              {t("cancel")}
            </LinkButton>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
