"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat } from "@/i18n/use-format";
import type { CurrencyLike } from "@/lib/accounts";
import type { Split, Valuation } from "@/lib/valuation";

export function BalanceCards({
  valuation,
  base,
  loading,
}: {
  valuation: Valuation | null;
  base: CurrencyLike | null;
  loading: boolean;
}) {
  const t = useTranslations("balances");
  const unpriced = valuation?.unpriced.length ?? 0;

  return (
    <div className="space-y-4">
      <BalanceCard
        label={t("total")}
        split={valuation}
        base={base}
        loading={loading}
        emphasis
        footnote={unpriced > 0 ? t("unpriced", { count: unpriced }) : undefined}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <BalanceCard
          label={t("bank")}
          split={valuation?.byType.bank ?? null}
          base={base}
          loading={loading}
        />
        <BalanceCard
          label={t("crypto")}
          split={valuation?.byType.crypto ?? null}
          base={base}
          loading={loading}
        />
        <BalanceCard
          label={t("other")}
          split={valuation?.byType.other ?? null}
          base={base}
          loading={loading}
        />
      </div>
    </div>
  );
}

export function BalanceCard({
  label,
  split,
  base,
  loading,
  emphasis = false,
  footnote,
}: {
  label: string;
  split: Split | null;
  base: CurrencyLike | null;
  loading: boolean;
  emphasis?: boolean;
  footnote?: string;
}) {
  const t = useTranslations("balances");
  const format = useFormat();

  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          {loading || !split ? (
            <Skeleton className={emphasis ? "h-10 w-48" : "h-8 w-32"} />
          ) : (
            <p
              className={
                emphasis
                  ? "font-heading text-4xl font-semibold tabular-nums"
                  : "font-heading text-2xl font-semibold tabular-nums"
              }
            >
              {format.money(split.total, base)}
            </p>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-3 border-t pt-3 text-sm">
          <SplitLine
            label={t("liquid")}
            value={split?.liquid}
            base={base}
            loading={loading}
          />
          <SplitLine
            label={t("nonLiquid")}
            value={split?.nonLiquid}
            base={base}
            loading={loading}
          />
        </dl>

        {footnote ? (
          <p className="text-xs text-muted-foreground">{footnote}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function SplitLine({
  label,
  value,
  base,
  loading,
}: {
  label: string;
  value: number | undefined;
  base: CurrencyLike | null;
  loading: boolean;
}) {
  const format = useFormat();

  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">
        {loading || value === undefined ? (
          <Skeleton className="h-4 w-20" />
        ) : (
          format.money(value, base)
        )}
      </dd>
    </div>
  );
}
