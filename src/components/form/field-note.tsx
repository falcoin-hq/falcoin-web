/*
 * The line under a form field: a message already translated, else a
 * validation key from the "validation" messages, else the hint. A key it does
 * not know reads as a plain "not valid" rather than leaking.
 */
"use client";

import { useMessages, useTranslations } from "next-intl";
import type * as React from "react";

import type { Messages } from "@/i18n/load-messages";

type ValidationKey = keyof Messages["validation"];

export type FieldNoteProps = {
  error: string | undefined;
  message: string | null | undefined;
  hint: string | undefined;
};

function isValidationKey(
  issue: string,
  validation: Messages["validation"],
): issue is ValidationKey {
  return Object.hasOwn(validation, issue);
}

export function FieldNote({
  error,
  message,
  hint,
}: FieldNoteProps): React.JSX.Element | null {
  const t = useTranslations("validation");
  const { validation } = useMessages();
  const describeIssue = (issue: string): string =>
    isValidationKey(issue, validation) ? t(issue) : t("invalid");
  const alert = message || (error ? describeIssue(error) : null);

  if (alert) {
    return (
      <p className="text-xs text-destructive" role="alert">
        {alert}
      </p>
    );
  }

  return hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null;
}
