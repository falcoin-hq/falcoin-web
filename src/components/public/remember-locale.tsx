"use client";

import * as React from "react";

import type { Locale } from "@/i18n/locales";
import { saveLocale } from "@/i18n/saved-locale";

export function RememberLocale({ locale }: { locale: Locale }) {
  React.useEffect(() => {
    saveLocale(locale);
  }, [locale]);

  return null;
}
