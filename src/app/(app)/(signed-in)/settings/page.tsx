"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, ShieldCheckIcon, ShieldIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { PageHeader } from "@/components/data/page-header";
import { DeleteAccountDialog } from "@/components/entities/delete-account-dialog";
import { EraseDataDialog } from "@/components/entities/erase-data-dialog";
import { PreferencesCard } from "@/components/entities/preferences-card";
import {
  ProfileFields,
  profileFormValues,
} from "@/components/entities/profile-fields";
import { TwoFactorDialog } from "@/components/entities/two-factor-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Spinner } from "@/components/spinner";
import { useToastError } from "@/i18n/use-error-messages";
import { useFormat } from "@/i18n/use-format";
import { isAuthMethod } from "@/lib/auth/providers";
import { displayText } from "@/lib/format";
import { disableTotp } from "@/lib/mfa";
import { useRecord } from "@/hooks/use-record";
import { fetchAccountCatalog } from "@/lib/queries";
import { profilesRepository } from "@/lib/repositories";
import { cn } from "@/lib/utils";
import { profileSchema, type ProfileFormValues } from "@/lib/schemas";

export default function SettingsPage() {
  const t = useTranslations("settings");
  const { profile, user, loading, isSuperadmin, refreshProfile } = useAuth();
  const catalog = useRecord(fetchAccountCatalog);

  if (loading) {
    return <Spinner />;
  }

  if (!profile) {
    return <PageHeader title={t("title")} description={t("profileMissing")} />;
  }

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <ProfileSection profile={profile} onSaved={refreshProfile} />
          <LanguageCard />
          <PreferencesCard
            userId={profile.id}
            baseCurrency={profile.base_currency_id}
            currencies={catalog.data?.currencies ?? []}
            onSaved={refreshProfile}
          />
          <SecuritySection
            mfaEnabled={profile.mfa_enabled}
            onChanged={refreshProfile}
          />
          <DangerSection
            username={profile.username}
            isSuperadmin={isSuperadmin}
          />
        </div>

        <AccountFacts
          email={user?.email ?? profile.email}
          createdAt={profile.created_at}
          emailConfirmedAt={profile.email_confirmed_at}
          lastSeenAt={profile.last_seen_at}
          providers={profile.auth_providers}
        />
      </div>
    </>
  );
}

function ProfileSection({
  profile,
  onSaved,
}: {
  profile: NonNullable<ReturnType<typeof useAuth>["profile"]>;
  onSaved: () => void;
}) {
  const t = useTranslations("settings.profile");
  const toastError = useToastError();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: profileFormValues(profile),
  });

  React.useEffect(() => {
    reset(profileFormValues(profile));
  }, [profile, reset]);

  async function onSubmit(values: ProfileFormValues) {
    try {
      await profilesRepository.update(profile.id, values);
      toast.success(t("updated"));
      onSaved();
    } catch (error) {
      toastError("saveProfile", error);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          id="settings-profile"
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <ProfileFields
            register={register}
            errors={errors}
            idPrefix="settings-"
          />
        </form>
      </CardContent>
      <CardFooter className="justify-end">
        <Button
          type="submit"
          form="settings-profile"
          disabled={isSubmitting || !isDirty}
        >
          {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
          {t("save")}
        </Button>
      </CardFooter>
    </Card>
  );
}

function SecuritySection({
  mfaEnabled,
  onChanged,
}: {
  mfaEnabled: boolean;
  onChanged: () => void;
}) {
  const t = useTranslations("settings.security");
  const toastError = useToastError();
  const [disabling, setDisabling] = React.useState(false);
  const [setupOpen, setSetupOpen] = React.useState(false);

  async function turnOff() {
    setDisabling(true);

    try {
      await disableTotp();
      toast.success(t("turnedOff"));
      onChanged();
    } catch (error) {
      toastError("turnOffTwoFactor", error);
    } finally {
      setDisabling(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {mfaEnabled ? (
            <ShieldCheckIcon className="size-4 text-primary" aria-hidden />
          ) : (
            <ShieldIcon className="size-4 text-muted-foreground" aria-hidden />
          )}
          {t("title")}
          {mfaEnabled ? <Badge variant="secondary">{t("on")}</Badge> : null}
        </CardTitle>
        <CardDescription>
          {mfaEnabled ? t("onDescription") : t("offDescription")}
        </CardDescription>
      </CardHeader>

      <CardFooter className="justify-end gap-2">
        {mfaEnabled ? (
          <>
            <Button
              variant="outline"
              onClick={() => void turnOff()}
              disabled={disabling}
            >
              {disabling ? <Loader2Icon className="animate-spin" /> : null}
              {t("turnOff")}
            </Button>
            <Button variant="outline" onClick={() => setSetupOpen(true)}>
              {t("replace")}
            </Button>
          </>
        ) : (
          <Button onClick={() => setSetupOpen(true)}>{t("setUp")}</Button>
        )}
      </CardFooter>

      <TwoFactorDialog open={setupOpen} onOpenChange={setSetupOpen} />
    </Card>
  );
}

function DangerSection({
  username,
  isSuperadmin,
}: {
  username: string;
  isSuperadmin: boolean;
}) {
  const t = useTranslations("settings.danger");

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="text-destructive">{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>

      <CardContent className="divide-y">
        <div className="flex items-center justify-between gap-4 pb-4">
          <div className="space-y-1">
            <p className="text-sm font-medium">{t("eraseTitle")}</p>
            <p className="text-sm text-muted-foreground">{t("eraseDetail")}</p>
          </div>
          <EraseDataDialog />
        </div>

        <div className="flex items-center justify-between gap-4 pt-4">
          <div className="space-y-1">
            <p className="text-sm font-medium">{t("deleteTitle")}</p>
            <p className="text-sm text-muted-foreground">
              {isSuperadmin ? t("deleteSuperadmin") : t("deleteDetail")}
            </p>
          </div>
          {isSuperadmin ? null : <DeleteAccountDialog username={username} />}
        </div>
      </CardContent>
    </Card>
  );
}

function AccountFacts({
  email,
  createdAt,
  emailConfirmedAt,
  lastSeenAt,
  providers,
}: {
  email: string | null;
  createdAt: string;
  emailConfirmedAt: string | null;
  lastSeenAt: string | null;
  providers: string[];
}) {
  const t = useTranslations("settings.facts");
  const methods = useTranslations("auth.methods");
  const format = useFormat();
  const methodNames = providers.map((provider) =>
    isAuthMethod(provider) ? methods(`${provider}.name`) : provider,
  );

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <Fact label={t("email")} value={email || null} />
        <Fact label={t("since")} value={format.dateTime(createdAt)} />
        {email ? (
          <Fact
            label={t("emailConfirmed")}
            value={
              emailConfirmedAt ? format.dateTime(emailConfirmedAt) : t("notYet")
            }
          />
        ) : null}
        <Fact
          label={t("lastSignIn")}
          value={lastSeenAt ? format.dateTime(lastSeenAt) : null}
        />
        <Fact
          label={t("methods")}
          value={methodNames.length ? methodNames.join(", ") : null}
        />
      </CardContent>
    </Card>
  );
}

function LanguageCard() {
  const t = useTranslations("settings.language");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <LanguageSwitcher />
      </CardContent>
    </Card>
  );
}

function Fact({
  label,
  value,
  className,
}: {
  label: string;
  value?: string | null;
  className?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("truncate font-medium", className)}>
        {displayText(value)}
      </span>
    </div>
  );
}
