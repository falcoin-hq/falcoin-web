"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";

const FIND_A_WALLET_URL = "https://ethereum.org/en/wallets/find-wallet/";

export type WalletMissingNoticeProps = { onSearchAgain: () => void };

export function WalletMissingNotice({
  onSearchAgain,
}: WalletMissingNoticeProps): React.JSX.Element {
  const t = useTranslations("auth.wallet");

  return (
    <div role="status" className="space-y-2 rounded-lg border p-3 text-sm">
      <p className="font-medium">{t("noneTitle")}</p>
      <p className="text-muted-foreground">{t("noneDetail")}</p>
      <a
        href={FIND_A_WALLET_URL}
        target="_blank"
        rel="noreferrer"
        className="font-medium underline underline-offset-4"
      >
        {t("findOne")}
      </a>
      <Button
        variant="ghost"
        size="sm"
        className="w-full"
        onClick={onSearchAgain}
      >
        {t("searchAgain")}
      </Button>
    </div>
  );
}
