"use client";

import { CheckCircle2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

export type SignUpLinkSentProps = { email: string };

export function SignUpLinkSent({
  email,
}: SignUpLinkSentProps): React.JSX.Element {
  const t = useTranslations("start.finish.email");

  return (
    <div
      role="status"
      className="flex gap-2.5 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm"
    >
      <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-primary" />
      <div className="space-y-1">
        <p className="font-medium">{t("sentTitle")}</p>
        <p className="text-muted-foreground">{t("sentDetail", { email })}</p>
      </div>
    </div>
  );
}
