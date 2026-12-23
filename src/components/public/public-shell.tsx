import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { RememberLocale } from "@/components/public/remember-locale";
import { LOCALES, type Locale } from "@/i18n/locales";

export async function PublicShell({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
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
        <nav aria-label={t("languages")} className="flex gap-1 text-sm">
          {LOCALES.map((option) => (
            <a
              key={option}
              href={`/${option}/`}
              hrefLang={option}
              lang={option}
              aria-current={option === locale ? "page" : undefined}
              className={
                option === locale
                  ? "rounded-md bg-muted px-2 py-1 font-medium"
                  : "rounded-md px-2 py-1 text-muted-foreground hover:text-foreground"
              }
            >
              {languages(option)}
            </a>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        {children}
      </main>

      <footer className="border-t px-4 py-6 text-sm text-muted-foreground">
        <nav
          aria-label={t("footer")}
          className="mx-auto flex max-w-3xl flex-wrap gap-4"
        >
          <Link href="/start/">{t("start")}</Link>
          <Link href="/login/">{t("signIn")}</Link>
          <Link href={`/${locale}/security/`}>{t("security")}</Link>
          <Link href={`/${locale}/privacy/`}>{t("privacy")}</Link>
        </nav>
      </footer>
    </div>
  );
}
