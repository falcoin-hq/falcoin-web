"use client";

import { InfoIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { buttonVariants } from "@/components/ui/button";
import { useLocale } from "@/i18n/use-locale";
import { buildDocsHref, type DocsTopic } from "@/lib/docs-links";

export type DocsInfoLinkProps = { topic: DocsTopic };

export function DocsInfoLink({ topic }: DocsInfoLinkProps): React.JSX.Element {
  const t = useTranslations("docsLinks");
  const { locale } = useLocale();

  return (
    <a
      href={buildDocsHref(locale, topic)}
      target="_blank"
      rel="noreferrer"
      aria-label={t("learnMore")}
      title={t("learnMore")}
      className={buttonVariants({
        variant: "ghost",
        size: "icon-sm",
        className: "text-muted-foreground",
      })}
    >
      <InfoIcon aria-hidden />
    </a>
  );
}
