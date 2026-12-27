"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FactRow } from "@/components/ui/fact-row";
import { useAuth } from "@/hooks/use-auth";
import { useFormat } from "@/i18n/use-format";
import { SETTINGS_PATH } from "@/lib/paths";

const LINK_CLASS = "text-foreground underline-offset-4 hover:underline";

export function HomePage(): React.JSX.Element {
  const t = useTranslations("home");
  const format = useFormat();
  const { profile, user } = useAuth();

  return (
    <>
      <PageHeader
        title={t("welcome", { name: profile?.username ?? "" })}
        description={t("description")}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("account.title")}</CardTitle>
            <CardDescription>{t("account.description")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <FactRow label={t("account.username")} value={profile?.username} />
            <FactRow label={t("account.email")} value={user?.email} />
            <FactRow
              label={t("account.since")}
              value={profile ? format.dateTime(profile.created_at) : null}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("start.title")}</CardTitle>
            <CardDescription>{t("start.description")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              {t.rich("start.currency", {
                link: (chunks) => (
                  <Link href={SETTINGS_PATH} className={LINK_CLASS}>
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
