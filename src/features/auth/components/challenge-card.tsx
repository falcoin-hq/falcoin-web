/*
 * The second factor a session still owes after its first one, answered with
 * a security key or passkey, or with the code of an authenticator app,
 * whichever the account has; it may choose when it has both.
 */
"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChallengeFactors } from "@/features/auth/components/challenge-factors";
import { LinkButton } from "@/features/auth/components/link-button";
import { useAuth } from "@/hooks/use-auth";
import { useVerifiedFactors } from "@/hooks/use-verified-factors";

export function ChallengeCard(): React.JSX.Element {
  const t = useTranslations("login.challenge");
  const { signOut } = useAuth();
  const factors = useVerifiedFactors();

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <ChallengeFactors factors={factors} />

        <p className="text-center text-sm text-muted-foreground">
          {t("lost")}{" "}
          <LinkButton onClick={() => void signOut()}>{t("signOut")}</LinkButton>
        </p>
      </CardContent>
    </Card>
  );
}
