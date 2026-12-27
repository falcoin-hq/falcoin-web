"use client";

import { WalletIcon } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import type { DiscoveredWallet } from "@/features/auth/lib/wallet";

export type WalletChoicesProps = {
  wallets: DiscoveredWallet[];
  onChoose: (wallet: DiscoveredWallet) => void;
};

export function WalletChoices({
  wallets,
  onChoose,
}: WalletChoicesProps): React.JSX.Element {
  const t = useTranslations("auth.wallet");

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{t("choose")}</p>
      {wallets.map((wallet) => (
        <Button
          key={wallet.info.uuid}
          variant="outline"
          className="w-full justify-start"
          onClick={() => onChoose(wallet)}
        >
          {wallet.info.icon ? (
            <Image
              src={wallet.info.icon}
              alt=""
              width={16}
              height={16}
              unoptimized
              className="size-4"
            />
          ) : (
            <WalletIcon className="size-4" />
          )}
          {wallet.info.name}
        </Button>
      ))}
    </div>
  );
}
