"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

export function OrSeparator(): React.JSX.Element {
  const t = useTranslations("login");

  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-border" />
      <span className="text-xs text-muted-foreground">{t("or")}</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
