"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import { LOGIN_PATH } from "@/lib/paths";

export type FunnelFooterProps = {
  canGoBack: boolean;
  onBack: () => void;
};

export function FunnelFooter({
  canGoBack,
  onBack,
}: FunnelFooterProps): React.JSX.Element {
  const t = useTranslations("start");

  return (
    <div className="flex items-center justify-between text-sm">
      {canGoBack ? (
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeftIcon />
          {t("back")}
        </Button>
      ) : (
        <span />
      )}
      <p className="text-muted-foreground">
        {t("haveAccount")}{" "}
        <Link
          href={LOGIN_PATH}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {t("signIn")}
        </Link>
      </p>
    </div>
  );
}
