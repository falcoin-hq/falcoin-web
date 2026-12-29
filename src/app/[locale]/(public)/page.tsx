import { setRequestLocale } from "next-intl/server";
import type * as React from "react";

import { LandingPage } from "@/features/public/components/landing-page";
import { type LocalePageProps, localeParam } from "@/i18n/public-page";

export { generateLandingMetadata as generateMetadata } from "@/i18n/public-page";

export default async function LandingRoute({
  params,
}: LocalePageProps): Promise<React.JSX.Element> {
  const locale = await localeParam(params);
  setRequestLocale(locale);

  return <LandingPage locale={locale} />;
}
