"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { useFormat } from "@/i18n/use-format";
import type { CurrencyLike } from "@/lib/accounts";
import { cn } from "@/lib/utils";
import { convert, type Rates } from "@/lib/valuation";

export function Money({
  amount,
  currencyId,
  currency,
  base,
  baseCurrency,
  rates,
  quotedAt,
  staleAfter,
  label,
  align = "left",
  className,
}: {
  amount: number | null;
  currencyId: number;
  currency?: CurrencyLike | null;
  base: number;
  baseCurrency: CurrencyLike | null;
  rates: Rates;
  quotedAt?: Date;
  staleAfter?: Date | null;
  label?: string | null;
  align?: "left" | "right";
  className?: string;
}) {
  const t = useTranslations("money");
  const format = useFormat();

  if (amount === null) {
    return <span className="text-muted-foreground/60">—</span>;
  }

  const converted = convert(amount, currencyId, base, rates);
  const original = format.money(amount, currency ?? null);
  const old =
    converted !== null &&
    quotedAt &&
    staleAfter &&
    quotedAt.getTime() < staleAfter.getTime();

  const details = [
    original,
    label,
    old
      ? t("priceOf", { date: format.dateTime(quotedAt.toISOString()) })
      : null,
  ].filter(Boolean);

  return (
    <span
      className={cn(
        "inline-flex flex-col leading-tight",
        align === "right" ? "items-end text-right" : "items-start",
        className,
      )}
    >
      <span className="font-medium tabular-nums">
        {converted === null ? original : format.money(converted, baseCurrency)}
      </span>
      {converted === null ? (
        <span className="text-xs text-muted-foreground">
          {label ? t("noRateFor", { label }) : t("noRate")}
        </span>
      ) : currencyId !== base || label || old ? (
        <span
          className={cn(
            "text-xs tabular-nums",
            old
              ? "text-amber-700 dark:text-amber-400"
              : "text-muted-foreground",
          )}
        >
          {details.join(" · ")}
        </span>
      ) : null}
    </span>
  );
}
