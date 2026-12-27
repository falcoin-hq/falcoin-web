"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { Badge } from "@/components/ui/badge";

export type MethodRowProps = {
  isLastUsed: boolean;
  children: React.ReactNode;
};

export function MethodRow({
  isLastUsed,
  children,
}: MethodRowProps): React.JSX.Element {
  const t = useTranslations("login");

  return (
    <div className="space-y-1.5">
      {isLastUsed ? (
        <Badge variant="secondary" className="ml-auto">
          {t("lastUsed")}
        </Badge>
      ) : null}
      {children}
    </div>
  );
}
