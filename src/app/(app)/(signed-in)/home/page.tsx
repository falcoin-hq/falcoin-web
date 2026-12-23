"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { useAuth } from "@/components/auth/auth-provider";
import { PageHeader } from "@/components/data/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useFormat } from "@/i18n/use-format";
import { displayText } from "@/lib/format";

const LINK_CLASS = "text-foreground underline-offset-4 hover:underline";

export default function HomePage() {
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
            <Row label={t("account.username")} value={profile?.username} />
            <Row label={t("account.email")} value={user?.email} />
            <Row
              label={t("account.since")}
              value={
                profile?.created_at ? format.dateTime(profile.created_at) : null
              }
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
              {t.rich("start.accounts", {
                link: (chunks) => (
                  <Link href="/accounts/" className={LINK_CLASS}>
                    {chunks}
                  </Link>
                ),
              })}
            </p>
            <p>
              {t.rich("start.currency", {
                link: (chunks) => (
                  <Link href="/settings/" className={LINK_CLASS}>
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

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="truncate font-medium">{displayText(value)}</span>
    </div>
  );
}
