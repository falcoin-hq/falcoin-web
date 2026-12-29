"use client";

import { BookOpenIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { buttonVariants } from "@/components/ui/button";
import { useLocale } from "@/i18n/use-locale";
import { buildDocsHref, findTopicOfAppPath } from "@/lib/docs-links";

export function DocsHeaderLink(): React.JSX.Element {
  const t = useTranslations("docsLinks");
  const { locale } = useLocale();
  const topic = findTopicOfAppPath(usePathname());

  return (
    <a
      href={buildDocsHref(locale, topic)}
      target="_blank"
      rel="noreferrer"
      className={buttonVariants({ variant: "ghost", size: "sm" })}
    >
      <BookOpenIcon aria-hidden />
      <span className="sr-only sm:not-sr-only">{t("documentation")}</span>
    </a>
  );
}
