"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import { FunnelHeading } from "@/features/auth/components/funnel-heading";

export type WelcomeStepProps = { onNext: () => void };

export function WelcomeStep({ onNext }: WelcomeStepProps): React.JSX.Element {
  const t = useTranslations("start.welcome");

  return (
    <>
      <FunnelHeading title={t("title")} lead={t("lead")} />
      <Button size="lg" onClick={onNext}>
        {t("next")}
      </Button>
    </>
  );
}
