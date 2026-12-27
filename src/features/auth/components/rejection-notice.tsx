"use client";

import { TriangleAlertIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import type { AuthCallbackError } from "@/lib/auth-callback";
import { z } from "@/lib/zod";

const knownRejectionSchema = z.enum([
  "access_denied",
  "user_banned",
  "otp_expired",
]);

export type RejectionNoticeProps = { error: AuthCallbackError };

export function RejectionNotice({
  error,
}: RejectionNoticeProps): React.JSX.Element {
  const t = useTranslations("login.rejection");
  const known = knownRejectionSchema.safeParse(error.code);

  return (
    <div
      role="alert"
      className="flex gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
    >
      <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="space-y-1">
        <p className="font-medium text-destructive">
          {known.success ? t(`${known.data}.title`) : t("other.title")}
        </p>
        <p className="text-muted-foreground">
          {known.success
            ? t(`${known.data}.detail`)
            : t("other.detail", { code: error.code ?? "" })}
        </p>
      </div>
    </div>
  );
}
