import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { RootProvider } from "fumadocs-ui/provider/next";
import { getTranslations } from "next-intl/server";
import type * as React from "react";

import { RememberLocale } from "@/components/layout/remember-locale";
import { DocsSearchDialog } from "@/features/docs/components/docs-search-dialog";
import { translateDocsUi } from "@/features/docs/lib/docs-ui-labels";
import { source } from "@/features/docs/lib/source";
import { DEFAULT_LOCALE, type Locale, LOCALES } from "@/i18n/locales";
import { HOME_PATH } from "@/lib/paths";

export type DocsShellProps = { locale: Locale; children: React.ReactNode };

export async function DocsShell({
  locale,
  children,
}: DocsShellProps): Promise<React.JSX.Element> {
  const t = await getTranslations({ locale, namespace: "docs" });
  const languages = await getTranslations({ locale, namespace: "language" });

  return (
    <RootProvider
      theme={{ enabled: false }}
      search={{ SearchDialog: DocsSearchDialog }}
      i18n={{
        locale,
        defaultLanguage: DEFAULT_LOCALE,
        hideLocale: "never",
        locales: LOCALES.map((code) => ({
          locale: code,
          name: languages(code),
        })),
        translations: translateDocsUi((key) => t(`ui.${key}`)),
      }}
    >
      <RememberLocale locale={locale} />
      <DocsLayout
        tree={source.getPageTree(locale)}
        nav={{ title: "Falcoin", url: `/${locale}/` }}
        links={[{ text: t("openApp"), url: HOME_PATH }]}
        themeSwitch={{ enabled: false }}
      >
        {children}
      </DocsLayout>
    </RootProvider>
  );
}
