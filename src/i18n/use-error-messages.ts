"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { describeError } from "@/lib/errors";

export type ToastTitleKey = Parameters<
  ReturnType<typeof useTranslations<"toasts">>
>[0];

export function useErrorMessage(): (error: unknown) => string {
  const t = useTranslations("errors");

  return React.useCallback(
    (error: unknown) => {
      const { key, code } = describeError(error);
      return t(key, { code: code ?? "" });
    },
    [t],
  );
}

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
