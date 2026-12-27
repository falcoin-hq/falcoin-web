"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { EmailSignUp } from "@/features/auth/components/email-sign-up";
import { FunnelHeading } from "@/features/auth/components/funnel-heading";
import { GoogleSignIn } from "@/features/auth/components/google-sign-in";
import { WalletSignIn } from "@/features/auth/components/wallet-sign-in";
import type { AuthMethod } from "@/lib/auth-methods";
import { START_PATH } from "@/lib/paths";

export type FinishStepProps = { method: AuthMethod };

export function FinishStep({ method }: FinishStepProps): React.JSX.Element {
  const t = useTranslations("start.finish");

  if (method === "google") {
    return (
      <>
        <FunnelHeading title={t("google.title")} lead={t("google.lead")} />
        <GoogleSignIn returnTo={START_PATH} variant="default" />
      </>
    );
  }

  if (method === "web3") {
    return (
      <>
        <FunnelHeading title={t("web3.title")} lead={t("web3.lead")} />
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
          {t("web3.dedicated")}
        </p>
        <WalletSignIn variant="default" />
      </>
    );
  }

  return <EmailSignUp />;
}
