"use client";

import { RefreshCwIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import { useNewVersion } from "@/hooks/use-new-version";

export function NewVersionBanner(): React.JSX.Element | null {
  const t = useTranslations("layout.newVersion");
  const isAvailable = useNewVersion();

  if (!isAvailable) return null;

  return (
    <div
      role="alert"
      className="flex items-center justify-center gap-3 bg-primary px-4 py-2 text-sm text-primary-foreground"
    >
      <span>{t("available")}</span>
      <Button
        variant="secondary"
        size="xs"
        onClick={() => window.location.reload()}
      >
        <RefreshCwIcon />
        {t("refresh")}
      </Button>
    </div>
  );
}
