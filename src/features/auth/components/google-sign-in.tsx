"use client";

import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { GoogleIcon } from "@/features/auth/components/google-icon";
import { writeLastAuthMethod } from "@/features/auth/lib/last-method";
import { signInWithGoogle } from "@/features/auth/lib/session";
import { authCallbackUrl } from "@/features/auth/lib/site-url";
import { useToastError } from "@/i18n/use-toast-error";

export type GoogleSignInProps = {
  returnTo?: string;
  variant?: "default" | "outline";
};

export function GoogleSignIn({
  returnTo,
  variant = "outline",
}: GoogleSignInProps): React.JSX.Element {
  const t = useTranslations("auth.google");
  const toastError = useToastError();
  const [isPending, setIsPending] = React.useState(false);

  async function handleClick(): Promise<void> {
    setIsPending(true);
    try {
      writeLastAuthMethod("google");
      await signInWithGoogle(authCallbackUrl(returnTo));
    } catch (error) {
      setIsPending(false);
      toastError("signIn", error);
    }
  }

  return (
    <Button
      variant={variant}
      size="lg"
      className="w-full justify-center"
      onClick={() => void handleClick()}
      disabled={isPending}
    >
      {isPending ? (
        <Loader2Icon className="animate-spin" />
      ) : (
        <GoogleIcon className="size-4" />
      )}
      {t("continue")}
    </Button>
  );
}
