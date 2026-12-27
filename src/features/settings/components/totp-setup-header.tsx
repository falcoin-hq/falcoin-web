"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type TotpSetupHeaderProps = { isWelcome: boolean };

export function TotpSetupHeader({
  isWelcome,
}: TotpSetupHeaderProps): React.JSX.Element {
  const t = useTranslations("twoFactor");

  return (
    <DialogHeader>
      <DialogTitle>
        {isWelcome ? t("welcomeTitle") : t("setupTitle")}
      </DialogTitle>
      <DialogDescription>
        {isWelcome ? t("welcomeDescription") : t("setupDescription")}
      </DialogDescription>
    </DialogHeader>
  );
}
