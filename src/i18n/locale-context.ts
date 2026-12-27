import * as React from "react";

import type { Locale } from "@/i18n/locales";

export type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

export const LocaleContext = React.createContext<LocaleContextValue | null>(
  null,
);
