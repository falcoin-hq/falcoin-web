"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { TotpCodeField } from "@/components/form/totp-code-field";
import type { TotpEnrolment } from "@/lib/mfa/totp";

export type TotpEnrolmentStepsProps = {
  enrolment: TotpEnrolment;
  code: string;
  error: string | null;
  onCodeChange: (code: string) => void;
  onSubmit: (event: React.FormEvent) => void;
};

export function TotpEnrolmentSteps({
  enrolment,
  code,
  error,
  onCodeChange,
  onSubmit,
}: TotpEnrolmentStepsProps): React.JSX.Element {
  const t = useTranslations("twoFactor");

  return (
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
        onSubmit={onSubmit}
        className="space-y-3"
        noValidate
      >
        <TotpCodeField
          label={t("typeCode")}
          hint={t("codeHint")}
          value={code}
          onChange={onCodeChange}
          error={error}
        />
      </form>
    </div>
  );
}
