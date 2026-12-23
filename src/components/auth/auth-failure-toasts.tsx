"use client";

import * as React from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { useToastError } from "@/i18n/use-error-messages";

export function AuthFailureToasts() {
  const { failure, dismissFailure } = useAuth();
  const toastError = useToastError();

  React.useEffect(() => {
    if (!failure) return;
    toastError(`auth.${failure.title}`, failure.error);
    dismissFailure();
  }, [failure, dismissFailure, toastError]);

  return null;
}
