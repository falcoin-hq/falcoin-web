"use client";

import { LanguagesIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { LOCALES } from "@/i18n/locales";
import { useLocale } from "@/i18n/use-locale";
import { cn } from "@/lib/utils";

export type LanguageSwitcherProps = { className?: string };

export function LanguageSwitcher({
  className,
}: LanguageSwitcherProps): React.JSX.Element {
  const t = useTranslations("language");
  const { locale, setLocale } = useLocale();

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={cn("flex items-center gap-1 text-sm", className)}
    >
      <LanguagesIcon className="size-4 text-muted-foreground" aria-hidden />
      {LOCALES.map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-pressed={option === locale}
          onClick={() => setLocale(option)}
          className={cn(
            "rounded-md px-2 py-1 transition-colors",
            option === locale
              ? "bg-muted font-medium text-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {t(option)}
        </button>
      ))}
    </div>
  );
}
