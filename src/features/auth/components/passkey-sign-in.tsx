/*
 * Sign-in with a passkey kept by the device, a password manager or a
 * security key. The passkey is the first factor: an account with an
 * authenticator app is then asked for its code, as after a password. A
 * prompt the person dismisses ends quietly.
 */
"use client";

import { KeyRoundIcon, Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { writeLastAuthMethod } from "@/features/auth/lib/last-method";
import { signInWithPasskey } from "@/features/auth/lib/session";
import { useToastError } from "@/i18n/use-toast-error";
import {
  canUsePasskeys,
  isPasskeyPromptDismissed,
} from "@/lib/passkey-support";

export function PasskeySignIn(): React.JSX.Element {
  const t = useTranslations("auth.passkey");
  const toastError = useToastError();
  const [isPending, setIsPending] = React.useState(false);
  const [isUnavailable, setIsUnavailable] = React.useState(false);

  async function handleClick(): Promise<void> {
    if (!canUsePasskeys()) {
      setIsUnavailable(true);
      return;
    }

    setIsPending(true);
    try {
      await signInWithPasskey();
      writeLastAuthMethod("passkey");
    } catch (error) {
      if (!isPasskeyPromptDismissed(error)) toastError("signIn", error);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        variant="outline"
        size="lg"
        className="w-full justify-center"
        onClick={() => void handleClick()}
        disabled={isPending}
      >
        {isPending ? (
          <Loader2Icon className="animate-spin" />
        ) : (
          <KeyRoundIcon className="size-4" />
        )}
        {t("continue")}
      </Button>
      {isUnavailable ? (
        <p role="alert" className="text-sm text-destructive">
          {t("unavailable")}
        </p>
      ) : null}
    </div>
  );
}
