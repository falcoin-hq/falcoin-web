import { getTranslations, setRequestLocale } from "next-intl/server";

import { Markdown } from "@/components/public/markdown";
import {
  alternates,
  localeParam,
  type LocalePageProps,
} from "@/i18n/public-page";
import { readPublicDoc } from "@/lib/public-docs";

export async function generateMetadata({ params }: LocalePageProps) {
  const locale = await localeParam(params);
  const t = await getTranslations({ locale, namespace: "public.security" });
  return { title: t("metaTitle"), alternates: alternates(locale, "security/") };
}

export default async function SecurityPage({ params }: LocalePageProps) {
  const locale = await localeParam(params);
  setRequestLocale(locale);

  return <Markdown source={await readPublicDoc(locale, "security")} />;
}
