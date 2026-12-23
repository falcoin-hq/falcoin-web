"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { useFormat } from "@/i18n/use-format";
import { useErrorMessage } from "@/i18n/use-error-messages";

export function RatesNotice({
  refreshed,
  error,
  loading,
}: {
  refreshed: { fiat: Date | null; crypto: Date | null };
  error: unknown;
  loading: boolean;
}) {
  const t = useTranslations("rates");
  const format = useFormat();
  const describe = useErrorMessage();

  if (loading) return null;

  if (error) {
    return (
      <p className="text-xs text-muted-foreground">
        {t("unreadable", { reason: describe(error) })}
      </p>
    );
  }

  const fiat = refreshed.fiat
    ? t("fiatAt", { date: format.date(refreshed.fiat.toISOString()) })
    : t("noFiat");
  const crypto = refreshed.crypto
    ? t("cryptoAt", { date: format.date(refreshed.crypto.toISOString()) })
    : t("noCrypto");

  return (
    <p className="text-xs text-muted-foreground">
      {t("converted", { fiat, crypto })}
    </p>
  );
}
