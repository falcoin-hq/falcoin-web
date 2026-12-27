/*
 * The second factor a session still owes after its first one, answered with
 * the code of the account's authenticator app.
 */
"use client";

import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LinkButton } from "@/features/auth/components/link-button";
import { TotpChallengeForm } from "@/features/auth/components/totp-challenge-form";
import { useVerifiedFactors } from "@/features/auth/hooks/use-verified-factors";
import { useAuth } from "@/hooks/use-auth";

export function ChallengeCard(): React.JSX.Element {
  const t = useTranslations("login.challenge");
  const { signOut } = useAuth();
  const factors = useVerifiedFactors();
  const totp = factors.rows.find((factor) => factor.factor_type === "totp");

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {totp ? (
          <TotpChallengeForm factorId={totp.id} />
        ) : (
          <Loader2Icon
            className="mx-auto size-5 animate-spin text-muted-foreground"
            aria-hidden
          />
        )}

        <p className="text-center text-sm text-muted-foreground">
          {t("lost")}{" "}
          <LinkButton onClick={() => void signOut()}>{t("signOut")}</LinkButton>
        </p>
      </CardContent>
    </Card>
  );
}
