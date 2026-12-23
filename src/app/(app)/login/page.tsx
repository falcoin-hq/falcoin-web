/*
 * Signing in to an existing account: Google, a wallet, or an email and its
 * password, plus the password reset and the second-factor challenge. Creating
 * an account happens in the funnel at /start. The reset request gives the
 * same answer whether or not an address has an account.
 */
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2Icon, Loader2Icon, TriangleAlertIcon } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { TotpCodeField } from "@/components/auth/totp-code-field";
import { WalletSignIn } from "@/components/auth/wallet-sign-in";
import { FormField } from "@/components/form/form-field";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Spinner } from "@/components/spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useErrorMessage, useToastError } from "@/i18n/use-error-messages";
import {
  getAuthCallbackError,
  type AuthCallbackError,
} from "@/lib/auth-callback";
import {
  readLastAuthMethod,
  writeLastAuthMethod,
} from "@/lib/auth/last-method";
import type { AuthMethod } from "@/lib/auth/providers";
import { verifyChallenge } from "@/lib/mfa";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  type ForgotPasswordFormValues,
  type ResetPasswordFormValues,
  type SignInFormValues,
} from "@/lib/schemas";
import { authCallbackUrl } from "@/lib/site-url";
import { getSupabase } from "@/lib/supabase";

type Mode = "sign-in" | "forgot-password";

export const HOME_PATH = "/home/";

export default function LoginPage() {
  const router = useRouter();
  const t = useTranslations("login");
  const {
    session,
    loading,
    configError,
    passwordRecovery,
    mfaChallengeRequired,
  } = useAuth();
  const [mode, setMode] = React.useState<Mode>("sign-in");
  const [lastMethod] = React.useState<AuthMethod | null>(readLastAuthMethod);

  const signedIn =
    Boolean(session) && !passwordRecovery && !mfaChallengeRequired;

  React.useEffect(() => {
    if (!loading && signedIn) {
      router.replace(HOME_PATH);
    }
  }, [loading, signedIn, router]);

  const rejection = getAuthCallbackError();

  if (loading || signedIn) {
    return <Spinner />;
  }

  if (passwordRecovery) {
    return (
      <Shell>
        <ResetPasswordCard />
      </Shell>
    );
  }

  if (mfaChallengeRequired) {
    return (
      <Shell>
        <ChallengeCard />
      </Shell>
    );
  }

  return (
    <Shell>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>
            {mode === "forgot-password"
              ? t("forgotDescription")
              : t("description")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {rejection ? <RejectionNotice error={rejection} /> : null}

          {configError ? (
            <p className="text-sm text-destructive">{t("configMissing")}</p>
          ) : mode === "forgot-password" ? (
            <ForgotPasswordForm onBack={() => setMode("sign-in")} />
          ) : (
            <SignInOptions lastMethod={lastMethod} onModeChange={setMode} />
          )}
        </CardContent>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 py-10">
      {children}
      <LanguageSwitcher />
    </div>
  );
}

function SignInOptions({
  lastMethod,
  onModeChange,
}: {
  lastMethod: AuthMethod | null;
  onModeChange: (mode: Mode) => void;
}) {
  const t = useTranslations("login");

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <MethodRow lastUsed={lastMethod === "google"}>
          <GoogleSignIn />
        </MethodRow>
        <MethodRow lastUsed={lastMethod === "web3"}>
          <WalletSignIn />
        </MethodRow>
      </div>

      <Separator />

      <MethodRow lastUsed={lastMethod === "email"}>
        <SignInForm onModeChange={onModeChange} />
      </MethodRow>

      <p className="text-center text-sm text-muted-foreground">
        {t("noAccount")}{" "}
        <Link
          href="/start/"
          className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
        >
          {t("createOne")}
        </Link>
      </p>
    </div>
  );
}

function MethodRow({
  lastUsed,
  children,
}: {
  lastUsed: boolean;
  children: React.ReactNode;
}) {
  const t = useTranslations("login");

  return (
    <div className="space-y-1.5">
      {lastUsed ? (
        <Badge variant="secondary" className="ml-auto">
          {t("lastUsed")}
        </Badge>
      ) : null}
      {children}
    </div>
  );
}

function SignInForm({ onModeChange }: { onModeChange: (mode: Mode) => void }) {
  const t = useTranslations("login");
  const toastError = useToastError();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: SignInFormValues) {
    const { error } = await getSupabase().auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });

    if (error) {
      toastError("signIn", error);
      return;
    }

    writeLastAuthMethod("email");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
      <FormField
        label={t("email")}
        htmlFor="email"
        error={errors.email?.message}
      >
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
      </FormField>

      <FormField
        label={t("password")}
        htmlFor="password"
        error={errors.password?.message}
      >
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          {...register("password")}
        />
      </FormField>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
        {t("signIn")}
      </Button>

      <p className="text-center text-sm">
        <LinkButton onClick={() => onModeChange("forgot-password")}>
          {t("forgotPassword")}
        </LinkButton>
      </p>
    </form>
  );
}

function ForgotPasswordForm({ onBack }: { onBack: () => void }) {
  const t = useTranslations("login");
  const toastError = useToastError();
  const [sent, setSent] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordFormValues) {
    const { error } = await getSupabase().auth.resetPasswordForEmail(
      values.email.trim(),
      { redirectTo: authCallbackUrl() },
    );

    if (error) {
      toastError("sendEmail", error);
      return;
    }

    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          className="flex gap-2.5 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm"
        >
          <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="space-y-1">
            <p className="font-medium">{t("checkInbox")}</p>
            <p className="text-muted-foreground">{t("resetSent")}</p>
          </div>
        </div>
        <Button variant="outline" className="w-full" onClick={onBack}>
          {t("backToSignIn")}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
      <FormField
        label={t("email")}
        htmlFor="recovery-email"
        error={errors.email?.message}
      >
        <Input
          id="recovery-email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
      </FormField>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
        {t("sendLink")}
      </Button>

      <p className="text-center text-sm">
        <LinkButton onClick={onBack}>{t("backToSignIn")}</LinkButton>
      </p>
    </form>
  );
}

function ResetPasswordCard() {
  const t = useTranslations("login");
  const toastError = useToastError();
  const { endPasswordRecovery, signOut } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmation: "" },
  });

  async function onSubmit(values: ResetPasswordFormValues) {
    const { error } = await getSupabase().auth.updateUser({
      password: values.password,
    });

    if (error) {
      toastError("setPassword", error);
      return;
    }

    writeLastAuthMethod("email");
    toast.success(t("passwordUpdated"));
    endPasswordRecovery();
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{t("resetTitle")}</CardTitle>
        <CardDescription>{t("resetDescription")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-3"
          noValidate
        >
          <FormField
            label={t("newPassword")}
            htmlFor="new-password"
            error={errors.password?.message}
            hint={t("passwordHint")}
          >
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
          </FormField>

          <FormField
            label={t("confirmPassword")}
            htmlFor="confirm-password"
            error={errors.confirmation?.message}
          >
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmation)}
              {...register("confirmation")}
            />
          </FormField>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
            {t("savePassword")}
          </Button>

          <p className="text-center text-sm">
            <LinkButton onClick={() => void signOut()}>
              {t("cancel")}
            </LinkButton>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}

function ChallengeCard() {
  const t = useTranslations("login.challenge");
  const describe = useErrorMessage();
  const { signOut } = useAuth();
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await verifyChallenge(code);
    } catch (cause) {
      setError(describe(cause));
      setCode("");
      setSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-3" noValidate>
          <TotpCodeField
            value={code}
            onChange={(next) => {
              setCode(next);
              setError(null);
            }}
            error={error ?? undefined}
            autoFocus
          />

          <Button
            type="submit"
            className="w-full"
            disabled={submitting || code.length !== 6}
          >
            {submitting ? <Loader2Icon className="animate-spin" /> : null}
            {t("verify")}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            {t("lost")}{" "}
            <LinkButton onClick={() => void signOut()}>
              {t("signOut")}
            </LinkButton>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}

const KNOWN_REJECTIONS = [
  "access_denied",
  "user_banned",
  "otp_expired",
] as const;

type KnownRejection = (typeof KNOWN_REJECTIONS)[number];

function isKnownRejection(code: string | null): code is KnownRejection {
  return KNOWN_REJECTIONS.includes(code as KnownRejection);
}

function RejectionNotice({ error }: { error: AuthCallbackError }) {
  const t = useTranslations("login.rejection");
  const known = isKnownRejection(error.code) ? error.code : null;

  return (
    <div
      role="alert"
      className="flex gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
    >
      <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="space-y-1">
        <p className="font-medium text-destructive">
          {known ? t(`${known}.title`) : t("other.title")}
        </p>
        <p className="text-muted-foreground">
          {known
            ? t(`${known}.detail`)
            : t("other.detail", { code: error.code ?? "" })}
        </p>
      </div>
    </div>
  );
}

function Separator() {
  const t = useTranslations("login");

  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-border" />
      <span className="text-xs text-muted-foreground">{t("or")}</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

function LinkButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
    >
      {children}
    </button>
  );
}
