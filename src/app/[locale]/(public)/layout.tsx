import { setRequestLocale } from "next-intl/server";
import type * as React from "react";

import { PublicShell } from "@/features/public/components/public-shell";
import { type LocalePageProps, localeParam } from "@/i18n/public-page";

export type PublicLayoutProps = LocalePageProps & {
  children: React.ReactNode;
};

export default async function PublicLayout({
  children,
  params,
}: PublicLayoutProps): Promise<React.JSX.Element> {
  const locale = await localeParam(params);
  setRequestLocale(locale);

  return <PublicShell locale={locale}>{children}</PublicShell>;
}
