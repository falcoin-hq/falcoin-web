/*
 * The language of the app pages. Resolved in the browser, since a static page
 * cannot know it: the account language, then the last one chosen on this
 * device, then the browser's, then English. Nothing is shown until its
 * messages are loaded, and changing it re-renders in place.
 */
"use client";

import { NextIntlClientProvider } from "next-intl";
import * as React from "react";

import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/hooks/use-auth";
import { LocaleContext } from "@/i18n/locale-context";
import type { Locale } from "@/i18n/locales";
import { resolveLocale } from "@/i18n/resolve-locale";
import { readSavedLocale, saveLocale } from "@/i18n/saved-locale";
import { useAccountLocaleSync } from "@/i18n/use-account-locale-sync";
import { useLoadedMessages } from "@/i18n/use-loaded-messages";

export type LocaleProviderProps = { children: React.ReactNode };

export function LocaleProvider({
  children,
}: LocaleProviderProps): React.JSX.Element {
  const { session } = useAuth();
  const [chosen, setChosen] = React.useState<Locale | null>(null);
  const resolved =
    chosen ??
    resolveLocale({
      accountLocale: session?.user.user_metadata["locale"],
      savedLocale: readSavedLocale(),
      browserLanguages: navigator.languages,
    });
  const loaded = useLoadedMessages(resolved);
  useAccountLocaleSync(resolved);

  React.useEffect(() => {
    document.documentElement.lang = resolved;
  }, [resolved]);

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
