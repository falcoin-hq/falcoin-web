"use client";

import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import { SecondFactorRow } from "@/features/settings/components/second-factor-row";
import type { ListResult } from "@/hooks/use-list";
import { useErrorMessage } from "@/i18n/use-error-message";
import type { SecondFactor } from "@/lib/mfa/factors";

export type SecondFactorListProps = {
  factors: ListResult<SecondFactor>;
  onRemoved: () => void;
};

export function SecondFactorList({
  factors,
  onRemoved,
}: SecondFactorListProps): React.JSX.Element | null {
  const t = useTranslations("settings.security");
  const describe = useErrorMessage();

  if (factors.isLoading) {
    return (
      <Loader2Icon
        className="mx-auto size-5 animate-spin text-muted-foreground"
        aria-hidden
      />
    );
  }

  if (factors.error) {
    return (
      <div role="alert" className="space-y-2 text-sm text-destructive">
        <p>{describe(factors.error)}</p>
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

  if (factors.rows.length === 0) return null;

  return (
    <ul aria-label={t("factors")} className="divide-y text-sm">
      {factors.rows.map((factor) => (
        <SecondFactorRow
          key={factor.id}
          factor={factor}
          onRemoved={onRemoved}
        />
      ))}
    </ul>
  );
}
