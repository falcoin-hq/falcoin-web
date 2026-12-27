"use client";

import * as React from "react";

import type { Locale } from "@/i18n/locales";
import { saveLocale } from "@/i18n/saved-locale";

export type RememberLocaleProps = { locale: Locale };

export function RememberLocale({ locale }: RememberLocaleProps): null {
  React.useEffect(() => {
    saveLocale(locale);
  }, [locale]);

  return null;
}
