import { setRequestLocale } from "next-intl/server";
import type * as React from "react";

import { DocsArticle } from "@/features/docs/components/docs-article";
import {
  type DocsRouteProps,
  resolveDocsPage,
} from "@/features/docs/lib/docs-route";

export type DocsRoutePageProps = DocsRouteProps;

export async function DocsRoutePage({
  params,
}: DocsRoutePageProps): Promise<React.JSX.Element> {
  const { locale, page } = await resolveDocsPage(params);
  setRequestLocale(locale);

  return <DocsArticle page={page} />;
}
