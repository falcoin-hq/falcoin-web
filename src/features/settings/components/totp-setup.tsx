"use client";

import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { TotpEnrolmentSteps } from "@/features/settings/components/totp-enrolment-steps";
import { TotpSetupHeader } from "@/features/settings/components/totp-setup-header";
import type { TotpEnrolment } from "@/lib/mfa/totp";

const CODE_LENGTH = 6;

export type TotpSetupProps = {
  enrolment: TotpEnrolment | null;
  isStarting: boolean;
  isWelcome: boolean;
  error: string | null;
  onCodeChange: () => void;
  onConfirm: (enrolment: TotpEnrolment, code: string) => Promise<boolean>;
};

export function TotpSetup({
  enrolment,
  isStarting,
  isWelcome,
  error,
  onCodeChange,
  onConfirm,
}: TotpSetupProps): React.JSX.Element {
  const t = useTranslations("twoFactor");
  const [code, setCode] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const isCodeComplete = code.length === CODE_LENGTH;
  const confirming = React.useRef(false);

  async function handleSubmit(
    event: React.FormEvent,
    pending: TotpEnrolment,
  ): Promise<void> {
    event.preventDefault();
    if (!isCodeComplete || confirming.current) return;
    confirming.current = true;
    setIsSubmitting(true);
    const isConfirmed = await onConfirm(pending, code);
    if (!isConfirmed) {
      setCode("");
      setIsSubmitting(false);
      confirming.current = false;
    }
  }

  function renderBody(): React.JSX.Element {
    if (isStarting) {
      return (
        <div className="flex h-64 items-center justify-center">
          <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
        </div>
      );
    }
    if (!enrolment) {
      return (
        <p className="text-sm text-muted-foreground">{t("couldNotStart")}</p>
      );
    }
    return (
      <TotpEnrolmentSteps
        enrolment={enrolment}
        code={code}
        error={error}
        onCodeChange={(next) => {
          setCode(next);
          onCodeChange();
        }}
        onSubmit={(event) => void handleSubmit(event, enrolment)}
      />
    );
  }

  return (
    <>
      <TotpSetupHeader isWelcome={isWelcome} />

      {renderBody()}

      <DialogFooter>
        <DialogClose
          render={<Button variant="outline" />}
          disabled={isSubmitting}
        >
          {isWelcome ? t("notNow") : t("cancel")}
        </DialogClose>
        <Button
          type="submit"
          form="two-factor-form"
          disabled={!enrolment || isSubmitting || !isCodeComplete}
        >
          {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
          {t("turnOn")}
        </Button>
      </DialogFooter>
    </>
  );
}
