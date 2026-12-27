"use client";

import * as React from "react";

import { loadMessages, type Messages } from "@/i18n/load-messages";
import type { Locale } from "@/i18n/locales";

export type LoadedMessages = { locale: Locale; messages: Messages };

export function useLoadedMessages(locale: Locale): LoadedMessages | null {
  const [loaded, setLoaded] = React.useState<LoadedMessages | null>(null);

  React.useEffect(() => {
    let isActive = true;
    void loadMessages(locale).then((messages) => {
      if (isActive) setLoaded({ locale, messages });
    });
    return () => {
      isActive = false;
    };
  }, [locale]);

  return loaded;
}
