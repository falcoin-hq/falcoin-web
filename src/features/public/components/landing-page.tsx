import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type * as React from "react";

import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/locales";
import { LOGIN_PATH, START_PATH } from "@/lib/paths";

const POINTS = ["local", "keys", "identity"] as const;

const LINK_CLASS = "font-medium underline underline-offset-4";

export type LandingPageProps = { locale: Locale };

export async function LandingPage({
  locale,
}: LandingPageProps): Promise<React.JSX.Element> {
  const t = await getTranslations({ locale, namespace: "public.landing" });

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          {t("title")}
        </h1>
        <p className="text-lg text-muted-foreground">{t("lead")}</p>
        <div className="flex flex-wrap gap-3">
          <Link href={START_PATH} className={buttonVariants()}>
            {t("start")}
          </Link>
          <Link
            href={LOGIN_PATH}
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
        <Link href={`/${locale}/docs/security/`} className={LINK_CLASS}>
          {t("securityLink")}
        </Link>
        <Link href={`/${locale}/docs/privacy/`} className={LINK_CLASS}>
          {t("privacyLink")}
        </Link>
      </section>
    </div>
  );
}
