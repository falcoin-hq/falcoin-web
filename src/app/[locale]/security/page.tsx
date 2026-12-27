import { setRequestLocale } from "next-intl/server";
import type * as React from "react";

import { PublicDocument } from "@/features/public/components/public-document";
import {
  documentMetadata,
  type LocalePageProps,
  localeParam,
} from "@/i18n/public-page";

export const generateMetadata = documentMetadata(
  "public.security",
  "security/",
);

export default async function SecurityRoute({
  params,
}: LocalePageProps): Promise<React.JSX.Element> {
  const locale = await localeParam(params);
  setRequestLocale(locale);

  return <PublicDocument locale={locale} doc="security" />;
}
