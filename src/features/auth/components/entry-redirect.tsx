/*
 * The entry point: a signed-in visitor goes home, anyone else to the public
 * page in their language. Without JavaScript, links to both languages.
 */
"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/hooks/use-auth";
import { LOCALES } from "@/i18n/locales";
import { useLocale } from "@/i18n/use-locale";
import { HOME_PATH } from "@/lib/paths";

function landingPath(locale: string): string {
  return `/${locale}/`;
}

export function EntryRedirect(): React.JSX.Element {
  const router = useRouter();
  const { session, isLoading } = useAuth();
  const { locale } = useLocale();

  React.useEffect(() => {
    if (isLoading) return;
    router.replace(session ? HOME_PATH : landingPath(locale));
  }, [isLoading, session, locale, router]);

  return (
    <>
      <Spinner />
      <noscript>
        <nav className="flex justify-center gap-4 pb-10 text-sm">
          {LOCALES.map((option) => (
            <a key={option} href={landingPath(option)} lang={option}>
              {option.toUpperCase()}
            </a>
          ))}
        </nav>
      </noscript>
    </>
  );
}
