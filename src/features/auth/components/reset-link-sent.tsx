"use client";

import { CheckCircle2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";

export type ResetLinkSentProps = { onBack: () => void };

export function ResetLinkSent({
  onBack,
}: ResetLinkSentProps): React.JSX.Element {
  const t = useTranslations("login");

  return (
    <div className="space-y-4">
      <div
        role="status"
        className="flex gap-2.5 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm"
      >
        <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-primary" />
        <div className="space-y-1">
          <p className="font-medium">{t("checkInbox")}</p>
          <p className="text-muted-foreground">{t("resetSent")}</p>
        </div>
      </div>
      <Button variant="outline" className="w-full" onClick={onBack}>
        {t("backToSignIn")}
      </Button>
    </div>
  );
}
