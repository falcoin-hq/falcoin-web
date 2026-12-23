/*
 * The entry point: a signed-in visitor goes home, anyone else to the public
 * page in their language. Without JavaScript, links to both languages.
 */
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/auth/auth-provider";
import { Spinner } from "@/components/spinner";
import { useLocale } from "@/i18n/locale-provider";
import { LOCALES } from "@/i18n/locales";

export const HOME_PATH = "/home/";

export function landingPath(locale: string): string {
  return `/${locale}/`;
}

export default function EntryPage() {
  const router = useRouter();
  const { session, loading } = useAuth();
  const { locale } = useLocale();

  React.useEffect(() => {
    if (loading) return;
    router.replace(session ? HOME_PATH : landingPath(locale));
  }, [loading, session, locale, router]);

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
