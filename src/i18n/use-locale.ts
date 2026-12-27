"use client";

import * as React from "react";

import { LocaleContext, type LocaleContextValue } from "@/i18n/locale-context";

export function useLocale(): LocaleContextValue {
  const context = React.useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used inside a <LocaleProvider>.");
  }
  return context;
}
