"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Spinner } from "@/components/ui/spinner";
import { AccountFacts } from "@/features/settings/components/account-facts";
import { DangerCard } from "@/features/settings/components/danger-card";
import { LanguageCard } from "@/features/settings/components/language-card";
import { PasskeysCard } from "@/features/settings/components/passkeys-card";
import { PreferencesCard } from "@/features/settings/components/preferences-card";
import { ProfileCard } from "@/features/settings/components/profile-card";
import { SecurityCard } from "@/features/settings/components/security-card";
import { useAuth } from "@/hooks/use-auth";

export function SettingsPage(): React.JSX.Element {
  const t = useTranslations("settings");
  const { profile, user, isLoading } = useAuth();

  if (isLoading) return <Spinner />;

  if (!profile) {
    return <PageHeader title={t("title")} description={t("profileMissing")} />;
  }

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <ProfileCard profile={profile} />
          <LanguageCard />
          <PreferencesCard
            userId={profile.id}
            baseCurrencyId={profile.base_currency_id}
          />
          <PasskeysCard />
          <SecurityCard />
          <DangerCard username={profile.username} />
        </div>

        <AccountFacts profile={profile} email={user?.email ?? profile.email} />
      </div>
    </>
  );
}
