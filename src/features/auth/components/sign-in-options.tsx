"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { GoogleSignIn } from "@/features/auth/components/google-sign-in";
import { MethodRow } from "@/features/auth/components/method-row";
import { OrSeparator } from "@/features/auth/components/or-separator";
import { PasskeySignIn } from "@/features/auth/components/passkey-sign-in";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { WalletSignIn } from "@/features/auth/components/wallet-sign-in";
import type { SignInMethod } from "@/features/auth/lib/last-method";
import { START_PATH } from "@/lib/paths";

export type SignInOptionsProps = {
  lastMethod: SignInMethod | null;
  onForgotPassword: () => void;
};

export function SignInOptions({
  lastMethod,
  onForgotPassword,
}: SignInOptionsProps): React.JSX.Element {
  const t = useTranslations("login");

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <MethodRow isLastUsed={lastMethod === "google"}>
          <GoogleSignIn />
        </MethodRow>
        <MethodRow isLastUsed={lastMethod === "web3"}>
          <WalletSignIn />
        </MethodRow>
        <MethodRow isLastUsed={lastMethod === "passkey"}>
          <PasskeySignIn />
        </MethodRow>
      </div>

      <OrSeparator />

      <MethodRow isLastUsed={lastMethod === "email"}>
        <SignInForm onForgotPassword={onForgotPassword} />
      </MethodRow>

      <p className="text-center text-sm text-muted-foreground">
        {t("noAccount")}{" "}
        <Link
          href={START_PATH}
          className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
        >
          {t("createOne")}
        </Link>
      </p>
    </div>
  );
}
