"use client";

import { useTranslations } from "next-intl";
import * as React from "react";

import { LinkButton } from "@/features/auth/components/link-button";
import { SecurityKeyChallenge } from "@/features/auth/components/security-key-challenge";
import { TotpChallengeForm } from "@/features/auth/components/totp-challenge-form";
import type { SecondFactor } from "@/lib/mfa/factors";

export type ChallengeMethodsProps = {
  keys: SecondFactor[];
  appFactorId: string | null;
};

export function ChallengeMethods({
  keys,
  appFactorId,
}: ChallengeMethodsProps): React.JSX.Element {
  const t = useTranslations("login.challenge");
  const [isUsingApp, setIsUsingApp] = React.useState(keys.length === 0);
  const canChoose = keys.length > 0 && appFactorId !== null;

  return (
    <div className="space-y-3">
      {appFactorId && isUsingApp ? (
        <>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
          <TotpChallengeForm factorId={appFactorId} />
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{t("keyDescription")}</p>
          <SecurityKeyChallenge keys={keys} />
        </>
      )}

      {canChoose ? (
        <p className="text-center text-sm">
          <LinkButton onClick={() => setIsUsingApp(!isUsingApp)}>
            {isUsingApp ? t("useKeyInstead") : t("useApp")}
          </LinkButton>
        </p>
      ) : null}
    </div>
  );
}
