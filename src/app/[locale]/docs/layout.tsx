import { setRequestLocale } from "next-intl/server";
import type * as React from "react";

import { DocsShell } from "@/features/docs/components/docs-shell";
import { type LocalePageProps, localeParam } from "@/i18n/public-page";

export type DocsRouteLayoutProps = LocalePageProps & {
  children: React.ReactNode;
};

export default async function DocsRouteLayout({
  children,
  params,
}: DocsRouteLayoutProps): Promise<React.JSX.Element> {
  const locale = await localeParam(params);
  setRequestLocale(locale);

  return <DocsShell locale={locale}>{children}</DocsShell>;
}
