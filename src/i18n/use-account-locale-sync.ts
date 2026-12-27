"use client";

import * as React from "react";

import { useAuth } from "@/hooks/use-auth";
import type { Locale } from "@/i18n/locales";
import { saveAccountLocale } from "@/lib/account-locale";

export function useAccountLocaleSync(locale: Locale): void {
  const { session, isLoading } = useAuth();
  const accountLocale: unknown = session?.user.user_metadata["locale"];
  const isSignedIn = Boolean(session);

  React.useEffect(() => {
    if (isLoading || !isSignedIn || accountLocale === locale) return;
    void saveAccountLocale(locale);
  }, [isLoading, isSignedIn, accountLocale, locale]);
}
