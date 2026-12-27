"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { type Step, STEPS } from "@/features/auth/lib/sign-up-steps";
import { cn } from "@/lib/utils";

export type FunnelProgressProps = { step: Step };

export function FunnelProgress({
  step,
}: FunnelProgressProps): React.JSX.Element {
  const t = useTranslations("start");
  const index = STEPS.indexOf(step);

  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={STEPS.length}
      aria-valuenow={index + 1}
      aria-label={t("progress", { current: index + 1, total: STEPS.length })}
      className="flex gap-1.5"
    >
      {STEPS.map((entry, position) => (
        <span
          key={entry}
          className={cn(
            "h-1 flex-1 rounded-full",
            position <= index ? "bg-primary" : "bg-muted",
          )}
        />
      ))}
    </div>
  );
}
