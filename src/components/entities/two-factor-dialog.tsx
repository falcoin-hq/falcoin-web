"use client";

import * as React from "react";
import Image from "next/image";
import { CheckCircle2Icon, Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { TotpCodeField } from "@/components/auth/totp-code-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useErrorMessage, useToastError } from "@/i18n/use-error-messages";
import {
  confirmEnrolment,
  startEnrolment,
  type TotpEnrolment,
} from "@/lib/mfa";
import { profilesRepository } from "@/lib/repositories";

const acceptBeingAskedAgain = () => undefined;

export function TwoFactorDialog({
  open,
  onOpenChange,
  welcome = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  welcome?: boolean;
}) {
  const t = useTranslations("twoFactor");
  const toastError = useToastError();
  const describe = useErrorMessage();
  const { profile, refreshProfile } = useAuth();

  const [enrolment, setEnrolment] = React.useState<TotpEnrolment | null>(null);
  const [starting, setStarting] = React.useState(false);
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState(false);

  const started = React.useRef(false);

  React.useEffect(() => {
    if (!open || started.current) return;
    started.current = true;
    setStarting(true);

    void startEnrolment()
      .then(setEnrolment)
      .catch((cause: unknown) => {
        toastError("startTwoFactor", cause);
      })
      .finally(() => {
        setStarting(false);
      });
  }, [open, toastError]);

  async function stampPromptWithoutBlockingClose() {
    if (!profile || profile.mfa_prompted_at) return;

    await profilesRepository
      .markMfaPrompted(profile.id)
      .catch(acceptBeingAskedAgain);
  }

  function closeAndStartOver() {
    started.current = false;
    setEnrolment(null);
    setCode("");
    setError(null);
    setSubmitting(false);
    setDone(false);

    void stampPromptWithoutBlockingClose().finally(refreshProfile);
    onOpenChange(false);
  }

  async function onSubmit(event: React.FormEvent, pending: TotpEnrolment) {
    event.preventDefault();
    if (code.length !== 6) return;

    setSubmitting(true);
    setError(null);

    try {
      await confirmEnrolment(pending.factorId, code, pending.replaces);
      await stampPromptWithoutBlockingClose();
      refreshProfile();
      setDone(true);
      toast.success(t("on"));
    } catch (cause) {
      setError(describe(cause));
      setCode("");
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={closeAndStartOver}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        {done ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle2Icon className="size-4 text-primary" aria-hidden />
                {t("on")}
              </DialogTitle>
              <DialogDescription>{t("onDetail")}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button />}>{t("done")}</DialogClose>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>
                {welcome ? t("welcomeTitle") : t("setupTitle")}
              </DialogTitle>
              <DialogDescription>
                {welcome ? t("welcomeDescription") : t("setupDescription")}
              </DialogDescription>
            </DialogHeader>

            {starting ? (
              <div className="flex h-64 items-center justify-center">
                <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
              </div>
            ) : enrolment ? (
              <div className="space-y-4">
                <div className="flex justify-center">
                  <Image
                    src={enrolment.qrCode}
                    alt={t("qrAlt")}
                    width={180}
                    height={180}
                    unoptimized
                    className="rounded-lg border bg-white p-2"
                  />
                </div>

                <details className="text-sm">
                  <summary className="cursor-pointer text-muted-foreground">
                    {t("howTitle")}
                  </summary>
                  <div className="mt-2 space-y-2 text-muted-foreground">
                    <p>{t("howIntro")}</p>
                    <ol className="list-decimal space-y-1 pl-5">
                      <li>{t("howInstall")}</li>
                      <li>{t("howScan")}</li>
                      <li>{t("howType")}</li>
                    </ol>
                    <p>{t("howAfter")}</p>
                  </div>
                </details>

                <details className="text-sm">
                  <summary className="cursor-pointer text-muted-foreground">
                    {t("cannotScan")}
                  </summary>
                  <p className="mt-2 text-muted-foreground">{t("manualKey")}</p>
                  <code className="mt-1 block break-all rounded bg-muted p-2 font-mono text-xs">
                    {enrolment.secret}
                  </code>
                </details>

                <form
                  id="two-factor-form"
                  onSubmit={(event) => void onSubmit(event, enrolment)}
                  className="space-y-3"
                  noValidate
                >
                  <TotpCodeField
                    label={t("typeCode")}
                    hint={t("codeHint")}
                    value={code}
                    onChange={(next) => {
                      setCode(next);
                      setError(null);
                    }}
                    error={error ?? undefined}
                  />
                </form>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("couldNotStart")}
              </p>
            )}

            <DialogFooter>
              <DialogClose
                render={<Button variant="outline" />}
                disabled={submitting}
              >
                {welcome ? t("notNow") : t("cancel")}
              </DialogClose>
              <Button
                type="submit"
                form="two-factor-form"
                disabled={!enrolment || submitting || code.length !== 6}
              >
                {submitting ? <Loader2Icon className="animate-spin" /> : null}
                {t("turnOn")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
