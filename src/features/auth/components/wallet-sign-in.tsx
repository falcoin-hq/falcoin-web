/*
 * Sign-in with an Ethereum wallet: finds the wallets the browser offers, lets
 * the person pick one when there are several, and explains what to do when
 * there is none. Used by the login page and by the sign-up funnel.
 */
"use client";

import { Loader2Icon, WalletIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { WalletChoices } from "@/features/auth/components/wallet-choices";
import { WalletMissingNotice } from "@/features/auth/components/wallet-missing-notice";
import { writeLastAuthMethod } from "@/features/auth/lib/last-method";
import {
  type DiscoveredWallet,
  discoverWallets,
  signInWithWallet,
} from "@/features/auth/lib/wallet";
import { useToastError } from "@/i18n/use-toast-error";

type Stage =
  | { kind: "idle" }
  | { kind: "searching" }
  | { kind: "none" }
  | { kind: "choosing"; wallets: DiscoveredWallet[] }
  | { kind: "signing" };

export type WalletSignInProps = { variant?: "default" | "outline" };

export function WalletSignIn({
  variant = "outline",
}: WalletSignInProps): React.JSX.Element {
  const t = useTranslations("auth.wallet");
  const toastError = useToastError();
  const [stage, setStage] = React.useState<Stage>({ kind: "idle" });

  async function signWith(wallet: DiscoveredWallet): Promise<void> {
    setStage({ kind: "signing" });
    try {
      writeLastAuthMethod("web3");
      await signInWithWallet(wallet.provider, t("statement"));
    } catch (error) {
      setStage({ kind: "idle" });
      toastError("signIn", error);
    }
  }

  async function search(): Promise<void> {
    setStage({ kind: "searching" });
    const [first, ...others] = await discoverWallets();

    if (!first) setStage({ kind: "none" });
    else if (others.length === 0) await signWith(first);
    else setStage({ kind: "choosing", wallets: [first, ...others] });
  }

  if (stage.kind === "none") {
    return <WalletMissingNotice onSearchAgain={() => void search()} />;
  }

  if (stage.kind === "choosing") {
    return (
      <WalletChoices
        wallets={stage.wallets}
        onChoose={(wallet) => void signWith(wallet)}
      />
    );
  }

  const isBusy = stage.kind === "searching" || stage.kind === "signing";

  return (
    <Button
      variant={variant}
      size="lg"
      className="w-full justify-center"
      onClick={() => void search()}
      disabled={isBusy}
    >
      {isBusy ? (
        <Loader2Icon className="animate-spin" />
      ) : (
        <WalletIcon className="size-4" />
      )}
      {stage.kind === "signing" ? t("confirmInWallet") : t("continue")}
    </Button>
  );
}
