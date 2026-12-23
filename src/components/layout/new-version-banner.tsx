"use client";

import { RefreshCwIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { useNewVersion } from "@/hooks/use-new-version";
import { Button } from "@/components/ui/button";

export function NewVersionBanner() {
  const t = useTranslations("layout.newVersion");
  const available = useNewVersion();

  if (!available) return null;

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
