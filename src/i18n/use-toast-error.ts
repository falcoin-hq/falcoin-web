"use client";

import { useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";

import { useErrorMessage } from "@/i18n/use-error-message";

export type ToastTitleKey = Parameters<
  ReturnType<typeof useTranslations<"toasts">>
>[0];

export function useToastError(): (
  title: ToastTitleKey,
  error: unknown,
) => void {
  const titles = useTranslations("toasts");
  const describe = useErrorMessage();

  return React.useCallback(
    (title: ToastTitleKey, error: unknown) => {
      console.error(`[app] ${title}:`, error);
      toast.error(titles(title), { description: describe(error) });
    },
    [titles, describe],
  );
}
