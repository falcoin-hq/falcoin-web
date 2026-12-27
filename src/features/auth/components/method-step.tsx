"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { Badge } from "@/components/ui/badge";
import { FunnelHeading } from "@/features/auth/components/funnel-heading";
import { ProviderIcon } from "@/features/auth/components/provider-icon";
import {
  AUTH_METHODS,
  type AuthMethod,
  RECOMMENDED_METHOD,
} from "@/lib/auth-methods";
import { cn } from "@/lib/utils";

export type MethodStepProps = {
  suggested: AuthMethod;
  onChoose: (method: AuthMethod) => void;
};

export function MethodStep({
  suggested,
  onChoose,
}: MethodStepProps): React.JSX.Element {
  const t = useTranslations("start.method");
  const names = useTranslations("auth.methods");

  return (
    <>
      <FunnelHeading title={t("title")} lead={t("lead")} />
      <div className="space-y-2">
        {AUTH_METHODS.map((method) => (
          <button
            key={method}
            type="button"
            onClick={() => onChoose(method)}
            className={cn(
              "flex w-full flex-col gap-1 rounded-lg border p-4 text-left transition-colors hover:bg-muted/60",
              method === suggested && "border-primary bg-primary/5",
            )}
          >
            <span className="flex flex-wrap items-center gap-2 font-medium">
              <ProviderIcon method={method} />
              {names(`${method}.name`)}
              {method === RECOMMENDED_METHOD ? (
                <Badge variant="secondary">{t("recommended")}</Badge>
              ) : null}
              {method === "web3" ? (
                <Badge variant="outline">{t("maxPrivacy")}</Badge>
              ) : null}
              {method === suggested ? <Badge>{t("suggested")}</Badge> : null}
            </span>
            <span className="text-sm text-muted-foreground">
              {t(`${method}.description`)}
            </span>
            <span className="text-xs text-muted-foreground">
              {t(`${method}.privacy`)}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
