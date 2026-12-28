"use client";

import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import { TotpChallengeForm } from "@/features/auth/components/totp-challenge-form";
import type { ListResult } from "@/hooks/use-list";
import { useErrorMessage } from "@/i18n/use-error-message";
import type { SecondFactor } from "@/lib/mfa/factors";

export type ChallengeFactorsProps = { factors: ListResult<SecondFactor> };

export function ChallengeFactors({
  factors,
}: ChallengeFactorsProps): React.JSX.Element {
  const t = useTranslations("login.challenge");
  const describe = useErrorMessage();
  const [app] = factors.rows;

  if (factors.isLoading) {
    return (
      <Loader2Icon
        className="mx-auto size-5 animate-spin text-muted-foreground"
        aria-hidden
      />
    );
  }

  if (factors.error || !app) {
    return (
      <div role="alert" className="space-y-2 text-sm text-destructive">
        <p>{factors.error ? describe(factors.error) : t("noFactor")}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void factors.refresh()}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("description")}</p>
      <TotpChallengeForm factorId={app.id} />
    </div>
  );
}
