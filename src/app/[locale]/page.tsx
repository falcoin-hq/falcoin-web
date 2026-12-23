import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { buttonVariants } from "@/components/ui/button";
import {
  alternates,
  localeParam,
  type LocalePageProps,
} from "@/i18n/public-page";

const POINTS = ["local", "keys", "identity"] as const;

export async function generateMetadata({ params }: LocalePageProps) {
  const locale = await localeParam(params);
  const t = await getTranslations({ locale, namespace: "public.landing" });
  return {
    title: t("metaTitle"),
    description: t("lead"),
    alternates: alternates(locale, ""),
  };
}

export default async function LandingPage({ params }: LocalePageProps) {
  const locale = await localeParam(params);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "public.landing" });

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          {t("title")}
        </h1>
        <p className="text-lg text-muted-foreground">{t("lead")}</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/start/" className={buttonVariants()}>
            {t("start")}
          </Link>
          <Link
            href="/login/"
            className={buttonVariants({ variant: "outline" })}
          >
            {t("signIn")}
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {POINTS.map((point) => (
          <div key={point} className="space-y-1 rounded-xl border p-4">
            <h2 className="text-sm font-medium">
              {t(`points.${point}.title`)}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t(`points.${point}.detail`)}
            </p>
          </div>
        ))}
      </section>

      <section className="flex flex-wrap gap-4 text-sm">
        <Link
          href={`/${locale}/security/`}
          className="font-medium underline underline-offset-4"
        >
          {t("securityLink")}
        </Link>
        <Link
          href={`/${locale}/privacy/`}
          className="font-medium underline underline-offset-4"
        >
          {t("privacyLink")}
        </Link>
      </section>
    </div>
  );
}
