"use client";

import * as React from "react";

import { useAuth } from "@/hooks/use-auth";
import { useToastError } from "@/i18n/use-toast-error";

export function AuthFailureToasts(): null {
  const { failure, dismissFailure } = useAuth();
  const toastError = useToastError();

  React.useEffect(() => {
    if (!failure) return;
    toastError(`auth.${failure.title}`, failure.error);
    dismissFailure();
  }, [failure, dismissFailure, toastError]);

  return null;
}
