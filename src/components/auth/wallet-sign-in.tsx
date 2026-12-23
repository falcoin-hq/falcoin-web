/*
 * Sign-in with an Ethereum wallet: finds the wallets the browser offers, lets
 * the person pick one when there are several, and explains what to do when
 * there is none. Used by the login page and by the sign-up funnel.
 */
"use client";

import * as React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Loader2Icon, WalletIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useToastError } from "@/i18n/use-error-messages";
import { writeLastAuthMethod } from "@/lib/auth/last-method";
import {
  discoverWallets,
  signInWithWallet,
  type DiscoveredWallet,
} from "@/lib/wallet";

export const FIND_A_WALLET_URL = "https://ethereum.org/en/wallets/find-wallet/";

type Stage =
  | { kind: "idle" }
  | { kind: "searching" }
  | { kind: "none" }
  | { kind: "choosing"; wallets: DiscoveredWallet[] }
  | { kind: "signing"; wallet: DiscoveredWallet };

export function WalletSignIn({
  variant = "outline",
}: {
  variant?: "default" | "outline";
}) {
  const t = useTranslations("auth.wallet");
  const toastError = useToastError();
  const [stage, setStage] = React.useState<Stage>({ kind: "idle" });

  async function signWith(wallet: DiscoveredWallet) {
    setStage({ kind: "signing", wallet });
    try {
      writeLastAuthMethod("web3");
      await signInWithWallet(wallet.provider, t("statement"));
    } catch (error) {
      setStage({ kind: "idle" });
      toastError("signIn", error);
    }
  }

  async function start() {
    setStage({ kind: "searching" });
    const wallets = await discoverWallets();

    if (wallets.length === 0) {
      setStage({ kind: "none" });
    } else if (wallets.length === 1) {
      await signWith(wallets[0]);
    } else {
      setStage({ kind: "choosing", wallets });
    }
  }

  if (stage.kind === "none") {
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
          onClick={() => void start()}
        >
          {t("searchAgain")}
        </Button>
      </div>
    );
  }

  if (stage.kind === "choosing") {
    return (
      <div className="space-y-2">
        <p className="text-sm font-medium">{t("choose")}</p>
        {stage.wallets.map((wallet) => (
          <Button
            key={wallet.info.uuid}
            variant="outline"
            className="w-full justify-start"
            onClick={() => void signWith(wallet)}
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

  const busy = stage.kind === "searching" || stage.kind === "signing";

  return (
    <Button
      variant={variant}
      size="lg"
      className="w-full justify-center"
      onClick={() => void start()}
      disabled={busy}
    >
      {busy ? (
        <Loader2Icon className="animate-spin" />
      ) : (
        <WalletIcon className="size-4" />
      )}
      {stage.kind === "signing" ? t("confirmInWallet") : t("continue")}
    </Button>
  );
}
