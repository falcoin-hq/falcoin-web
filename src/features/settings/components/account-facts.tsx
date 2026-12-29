"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { DocsInfoLink } from "@/components/docs/docs-info-link";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FactRow } from "@/components/ui/fact-row";
import { useFormat } from "@/i18n/use-format";
import { isAuthMethod } from "@/lib/auth-methods";
import type { Profile } from "@/lib/profile";

export type AccountFactsProps = {
  profile: Profile;
  email: string;
};

export function AccountFacts({
  profile,
  email,
}: AccountFactsProps): React.JSX.Element {
  const t = useTranslations("settings.facts");
  const methods = useTranslations("auth.methods");
  const format = useFormat();
  const methodNames = profile.auth_providers.map((provider) =>
    isAuthMethod(provider) ? methods(`${provider}.name`) : provider,
  );
  const confirmedAt = profile.email_confirmed_at;

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
        <CardAction>
          <DocsInfoLink topic="dataKept" />
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <FactRow label={t("email")} value={email} />
        <FactRow
          label={t("since")}
          value={format.dateTime(profile.created_at)}
        />
        {email ? (
          <FactRow
            label={t("emailConfirmed")}
            value={confirmedAt ? format.dateTime(confirmedAt) : t("notYet")}
          />
        ) : null}
        <FactRow
          label={t("lastSignIn")}
          value={
            profile.last_seen_at ? format.dateTime(profile.last_seen_at) : null
          }
        />
        <FactRow label={t("methods")} value={methodNames.join(", ")} />
      </CardContent>
    </Card>
  );
}
