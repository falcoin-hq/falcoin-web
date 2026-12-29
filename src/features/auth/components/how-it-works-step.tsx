"use client";

import {
  KeyRoundIcon,
  LockIcon,
  MonitorSmartphoneIcon,
  UserRoundIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import { FunnelHeading } from "@/features/auth/components/funnel-heading";
import { useLocale } from "@/i18n/use-locale";
import { buildDocsHref } from "@/lib/docs-links";

const HOW_POINTS = [
  { key: "encrypted", icon: LockIcon },
  { key: "keys", icon: KeyRoundIcon },
  { key: "identity", icon: UserRoundIcon },
  { key: "device", icon: MonitorSmartphoneIcon },
] as const;

const LINK_CLASS = "font-medium text-foreground underline underline-offset-4";

export type HowItWorksStepProps = { onNext: () => void };

export function HowItWorksStep({
  onNext,
}: HowItWorksStepProps): React.JSX.Element {
  const t = useTranslations("start.how");
  const { locale } = useLocale();

  return (
    <>
      <FunnelHeading title={t("title")} lead={t("lead")} />
      <ul className="space-y-3">
        {HOW_POINTS.map(({ key, icon: Icon }) => (
          <li key={key} className="flex gap-3">
            <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <div className="space-y-0.5">
              <p className="text-sm font-medium">{t(`${key}.title`)}</p>
              <p className="text-sm text-muted-foreground">
                {t(`${key}.detail`)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        {t.rich("more", {
          security: (chunks) => (
            <a
              href={buildDocsHref(locale, "security")}
              target="_blank"
              rel="noreferrer"
              className={LINK_CLASS}
            >
              {chunks}
            </a>
          ),
          privacy: (chunks) => (
            <a
              href={buildDocsHref(locale, "privacy")}
              target="_blank"
              rel="noreferrer"
              className={LINK_CLASS}
            >
              {chunks}
            </a>
          ),
        })}
      </p>
      <Button size="lg" onClick={onNext}>
        {t("next")}
      </Button>
    </>
  );
}
