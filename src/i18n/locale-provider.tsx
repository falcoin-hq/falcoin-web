/*
 * The language of the app pages. Resolved in the browser, since a static page
 * cannot know it: the account language, then the last one chosen on this
 * device, then the browser's, then English. Nothing is shown until its
 * messages are loaded, and changing it re-renders in place.
 */
"use client";

import * as React from "react";
import { NextIntlClientProvider } from "next-intl";

import { useAuth } from "@/components/auth/auth-provider";
import { Spinner } from "@/components/spinner";
import { loadMessages, type Messages } from "@/i18n/load-messages";
import type { Locale } from "@/i18n/locales";
import { resolveLocale } from "@/i18n/resolve-locale";
import { readSavedLocale, saveLocale } from "@/i18n/saved-locale";
import { getSupabase } from "@/lib/supabase";

export type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

export const LocaleContext = React.createContext<LocaleContextValue | null>(
  null,
);

function browserLanguages(): readonly string[] {
  return navigator.languages;
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const accountLocale = session?.user.user_metadata.locale as unknown;
  const signedIn = Boolean(session);

  const [chosen, setChosen] = React.useState<Locale | null>(null);
  const resolved =
    chosen ??
    resolveLocale({
      accountLocale,
      savedLocale: readSavedLocale(),
      browserLanguages: browserLanguages(),
    });

  const [loaded, setLoaded] = React.useState<{
    locale: Locale;
    messages: Messages;
  } | null>(null);

  React.useEffect(() => {
    let active = true;
    void loadMessages(resolved).then((messages) => {
      if (active) setLoaded({ locale: resolved, messages });
    });
    return () => {
      active = false;
    };
  }, [resolved]);

  React.useEffect(() => {
    document.documentElement.lang = resolved;
  }, [resolved]);

  React.useEffect(() => {
    if (loading || !signedIn || accountLocale === resolved) return;
    void getSupabase()
      .auth.updateUser({ data: { locale: resolved } })
      .catch(() => undefined);
  }, [loading, signedIn, accountLocale, resolved]);

  const setLocale = React.useCallback((locale: Locale) => {
    saveLocale(locale);
    setChosen(locale);
  }, []);

  const value = React.useMemo(
    () => ({ locale: resolved, setLocale }),
    [resolved, setLocale],
  );

  if (!loaded) return <Spinner />;

  return (
    <LocaleContext.Provider value={value}>
      <NextIntlClientProvider
        locale={loaded.locale}
        messages={loaded.messages}
        timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}
      >
        {children}
      </NextIntlClientProvider>
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const context = React.useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used inside a <LocaleProvider>.");
  }
  return context;
}
