"use client";

import { useTranslations } from "next-intl";
import * as React from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { RejectionNotice } from "@/features/auth/components/rejection-notice";
import { SignInOptions } from "@/features/auth/components/sign-in-options";
import { readLastAuthMethod } from "@/features/auth/lib/last-method";
import { useAuth } from "@/hooks/use-auth";
import { getAuthCallbackError } from "@/lib/auth-callback";
import type { AuthMethod } from "@/lib/auth-methods";

export function SignInCard(): React.JSX.Element {
  const t = useTranslations("login");
  const { configError } = useAuth();
  const [isForgotPassword, setIsForgotPassword] = React.useState(false);
  const [lastMethod] = React.useState<AuthMethod | null>(readLastAuthMethod);
  const rejection = getAuthCallbackError();

  function renderBody(): React.JSX.Element {
    if (configError) {
      return <p className="text-sm text-destructive">{t("configMissing")}</p>;
    }
    if (isForgotPassword) {
      return <ForgotPasswordForm onBack={() => setIsForgotPassword(false)} />;
    }
    return (
      <SignInOptions
        lastMethod={lastMethod}
        onForgotPassword={() => setIsForgotPassword(true)}
      />
    );
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>
          {isForgotPassword ? t("forgotDescription") : t("description")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {rejection ? <RejectionNotice error={rejection} /> : null}
        {renderBody()}
      </CardContent>
    </Card>
  );
}
