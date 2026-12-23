"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import {
  isAccountType,
  isCryptoSource,
  type AccountType,
  type CryptoSource,
} from "@/lib/accounts";

export function useAccountLabels() {
  const t = useTranslations("accounts");

  return React.useMemo(() => {
    const type = (value: AccountType) => t(`types.${value}.label`);
    const typeHint = (value: AccountType) => t(`types.${value}.hint`);
    const source = (value: CryptoSource) => t(`sources.${value}.label`);
    const sourceHint = (value: CryptoSource) => t(`sources.${value}.hint`);

    const ofAccount = (account: { type: string; source: string | null }) => {
      const typeLabel = isAccountType(account.type)
        ? type(account.type)
        : account.type;
      if (!account.source) return typeLabel;
      const sourceLabel = isCryptoSource(account.source)
        ? source(account.source)
        : account.source;
      return `${typeLabel} · ${sourceLabel}`;
    };

    return { type, typeHint, source, sourceHint, ofAccount };
  }, [t]);
}
