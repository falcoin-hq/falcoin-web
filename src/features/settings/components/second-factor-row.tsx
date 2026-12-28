"use client";

import { SmartphoneIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { RemoveFactorDialog } from "@/features/settings/components/remove-factor-dialog";
import { useFormat } from "@/i18n/use-format";
import type { SecondFactor } from "@/lib/mfa/factors";

export type SecondFactorRowProps = {
  factor: SecondFactor;
  onRemoved: () => void;
};

export function SecondFactorRow({
  factor,
  onRemoved,
}: SecondFactorRowProps): React.JSX.Element {
  const t = useTranslations("settings.security");
  const format = useFormat();
  const name = t("app");

  return (
    <li className="flex items-center justify-between gap-4 py-2">
      <div className="flex min-w-0 items-center gap-3">
        <SmartphoneIcon
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden
        />
        <div className="min-w-0">
          <p className="truncate font-medium">{name}</p>
          <p className="text-muted-foreground">
            {t("added", { date: format.dateTime(factor.created_at) })}
          </p>
        </div>
      </div>
      <RemoveFactorDialog
        factorId={factor.id}
        name={name}
        onRemoved={onRemoved}
      />
    </li>
  );
}
