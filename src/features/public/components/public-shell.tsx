import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type * as React from "react";

import { RememberLocale } from "@/components/layout/remember-locale";
import { PublicFooter } from "@/features/public/components/public-footer";
import { PublicLanguages } from "@/features/public/components/public-languages";
import type { Locale } from "@/i18n/locales";
import { deployedSourceCodeUrl } from "@/lib/site";

export type PublicShellProps = {
  locale: Locale;
  children: React.ReactNode;
};

export async function PublicShell({
  locale,
  children,
}: PublicShellProps): Promise<React.JSX.Element> {
  const t = await getTranslations({ locale, namespace: "public.shell" });
  const languages = await getTranslations({ locale, namespace: "language" });

  return (
    <div className="flex min-h-svh flex-col">
      <RememberLocale locale={locale} />
      <header className="flex h-14 items-center justify-between gap-4 border-b px-4">
        <Link
          href={`/${locale}/`}
          className="font-heading text-sm font-semibold tracking-tight"
        >
          Falcoin
        </Link>
        <div className="flex items-center gap-4">
          <Link href={`/${locale}/docs/`} className="text-sm">
            {t("documentation")}
          </Link>
          <PublicLanguages
            locale={locale}
            label={t("languages")}
            names={{ en: languages("en"), fr: languages("fr") }}
          />
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        {children}
      </main>

      <PublicFooter
        locale={locale}
        labels={{
          footer: t("footer"),
          start: t("start"),
          signIn: t("signIn"),
          security: t("security"),
          privacy: t("privacy"),
          sourceCode: t("sourceCode"),
        }}
        sourceCodeUrl={deployedSourceCodeUrl()}
      />
    </div>
  );
}
