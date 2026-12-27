/*
 * Setting up an authenticator app: scan the QR code, then type a code to
 * prove it works. Closing the dialog, done or not, stamps the profile so the
 * welcome offer is not made again.
 */
"use client";

import { useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { TotpSetup } from "@/features/settings/components/totp-setup";
import { TwoFactorDone } from "@/features/settings/components/two-factor-done";
import { useTotpEnrolment } from "@/features/settings/hooks/use-totp-enrolment";
import { markMfaPrompted } from "@/features/settings/lib/repositories";
import { useAuth } from "@/hooks/use-auth";
import { useErrorMessage } from "@/i18n/use-error-message";
import { useToastError } from "@/i18n/use-toast-error";
import { confirmTotpEnrolment, type TotpEnrolment } from "@/lib/mfa/totp";

export type TwoFactorDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  isWelcome?: boolean;
};

function acceptBeingAskedAgain(): undefined {
  return undefined;
}

export function TwoFactorDialog({
  isOpen,
  onOpenChange,
  isWelcome = false,
}: TwoFactorDialogProps): React.JSX.Element {
  const t = useTranslations("twoFactor");
  const toastError = useToastError();
  const describe = useErrorMessage();
  const { profile, refreshProfile } = useAuth();
  const reportStartFailure = React.useCallback(
    (cause: unknown) => toastError("startTwoFactor", cause),
    [toastError],
  );
  const { enrolment, isStarting, forget } = useTotpEnrolment(
    isOpen,
    reportStartFailure,
  );
  const [error, setError] = React.useState<string | null>(null);
  const [isDone, setIsDone] = React.useState(false);

  async function stampPrompt(): Promise<void> {
    if (!profile || profile.mfa_prompted_at) return;
    await markMfaPrompted(profile.id).catch(acceptBeingAskedAgain);
  }

  function handleClose(): void {
    forget();
    setError(null);
    setIsDone(false);
    void stampPrompt().finally(refreshProfile);
    onOpenChange(false);
  }

  async function handleConfirm(
    pending: TotpEnrolment,
    code: string,
  ): Promise<boolean> {
    setError(null);
    try {
      await confirmTotpEnrolment(pending, code);
    } catch (cause) {
      setError(describe(cause));
      return false;
    }
    await stampPrompt();
    refreshProfile();
    setIsDone(true);
    toast.success(t("on"));
    return true;
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        {isDone ? (
          <TwoFactorDone />
        ) : (
          <TotpSetup
            enrolment={enrolment}
            isStarting={isStarting}
            isWelcome={isWelcome}
            error={error}
            onCodeChange={() => setError(null)}
            onConfirm={handleConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
