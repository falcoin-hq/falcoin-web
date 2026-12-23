/*
 * The sign-up funnel: what Falcoin is, how it protects you, two questions
 * whose answers stay in this page, then the way in that suits you. A visitor
 * who is already signed in goes straight home.
 */
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  KeyRoundIcon,
  Loader2Icon,
  LockIcon,
  MonitorSmartphoneIcon,
  UserRoundIcon,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { useAuth } from "@/components/auth/auth-provider";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { ProviderIcon } from "@/components/auth/provider-icon";
import { WalletSignIn } from "@/components/auth/wallet-sign-in";
import { FormField } from "@/components/form/form-field";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Spinner } from "@/components/spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/i18n/locale-provider";
import { useToastError } from "@/i18n/use-error-messages";
import { writeLastAuthMethod } from "@/lib/auth/last-method";
import {
  AUTH_METHODS,
  RECOMMENDED_METHOD,
  type AuthMethod,
} from "@/lib/auth/providers";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/lib/schemas";
import { authCallbackUrl } from "@/lib/site-url";
import {
  NO_ANSWERS,
  STEPS,
  nextStep,
  previousStep,
  suggestedMethod,
  type Answers,
  type Step,
} from "@/lib/start/advice";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export const HOME_PATH = "/home/";
export const PASSWORD_STEP_PATH = "/start/password/";

export default function StartPage() {
  const router = useRouter();
  const t = useTranslations("start");
  const { session, loading } = useAuth();
  const [step, setStep] = React.useState<Step>("welcome");
  const [answers, setAnswers] = React.useState<Answers>(NO_ANSWERS);
  const [method, setMethod] = React.useState<AuthMethod | null>(null);

  React.useEffect(() => {
    if (!loading && session) router.replace(HOME_PATH);
  }, [loading, session, router]);

  if (loading || session) return <Spinner />;

  const forward = () => setStep(nextStep(step));

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between gap-4 px-4 py-3">
        <span className="font-heading text-sm font-semibold tracking-tight">
          Falcoin
        </span>
        <LanguageSwitcher />
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-6 px-4 pb-16">
        <Progress step={step} />

        {step === "welcome" ? <Welcome onNext={forward} /> : null}
        {step === "how" ? <HowItWorks onNext={forward} /> : null}
        {step === "questions" ? (
          <Questions answers={answers} onChange={setAnswers} onNext={forward} />
        ) : null}
        {step === "method" ? (
          <ChooseMethod
            suggested={suggestedMethod(answers)}
            onChoose={(chosen) => {
              setMethod(chosen);
              forward();
            }}
          />
        ) : null}
        {step === "finish" && method ? <Finish method={method} /> : null}

        <div className="flex items-center justify-between text-sm">
          {step === "welcome" ? (
            <span />
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setStep(previousStep(step))}
            >
              <ArrowLeftIcon />
              {t("back")}
            </Button>
          )}
          <p className="text-muted-foreground">
            {t("haveAccount")}{" "}
            <Link
              href="/login/"
              className="font-medium text-foreground underline underline-offset-4"
            >
              {t("signIn")}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

function Progress({ step }: { step: Step }) {
  const t = useTranslations("start");
  const index = STEPS.indexOf(step);

  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={STEPS.length}
      aria-valuenow={index + 1}
      aria-label={t("progress", { current: index + 1, total: STEPS.length })}
      className="flex gap-1.5"
    >
      {STEPS.map((entry, position) => (
        <span
          key={entry}
          className={cn(
            "h-1 flex-1 rounded-full",
            position <= index ? "bg-primary" : "bg-muted",
          )}
        />
      ))}
    </div>
  );
}

function Heading({ title, lead }: { title: string; lead: string }) {
  return (
    <div className="space-y-2">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">
        {title}
      </h1>
      <p className="text-muted-foreground">{lead}</p>
    </div>
  );
}

function Welcome({ onNext }: { onNext: () => void }) {
  const t = useTranslations("start.welcome");

  return (
    <>
      <Heading title={t("title")} lead={t("lead")} />
      <Button size="lg" onClick={onNext}>
        {t("next")}
      </Button>
    </>
  );
}

const HOW_POINTS = [
  { key: "encrypted", icon: LockIcon },
  { key: "keys", icon: KeyRoundIcon },
  { key: "identity", icon: UserRoundIcon },
  { key: "device", icon: MonitorSmartphoneIcon },
] as const;

function HowItWorks({ onNext }: { onNext: () => void }) {
  const t = useTranslations("start.how");
  const { locale } = useLocale();

  return (
    <>
      <Heading title={t("title")} lead={t("lead")} />
      <ul className="space-y-3">
        {HOW_POINTS.map(({ key, icon: Icon }) => (
          <li key={key} className="flex gap-3">
            <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <div className="space-y-0.5">
              <p className="text-sm font-medium">{t(`${key}.title`)}</p>
              <p className="text-sm text-muted-foreground">
                {t(`${key}.detail`)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        {t.rich("more", {
          security: (chunks) => (
            <a
              href={`/${locale}/security/`}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-foreground underline underline-offset-4"
            >
              {chunks}
            </a>
          ),
          privacy: (chunks) => (
            <a
              href={`/${locale}/privacy/`}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-foreground underline underline-offset-4"
            >
              {chunks}
            </a>
          ),
        })}
      </p>
      <Button size="lg" onClick={onNext}>
        {t("next")}
      </Button>
    </>
  );
}

function Questions({
  answers,
  onChange,
  onNext,
}: {
  answers: Answers;
  onChange: (answers: Answers) => void;
  onNext: () => void;
}) {
  const t = useTranslations("start.questions");

  return (
    <>
      <Heading title={t("title")} lead={t("lead")} />

      <Choice
        legend={t("priority.question")}
        options={[
          {
            value: "simplicity",
            label: t("priority.simplicity"),
            hint: t("priority.simplicityHint"),
          },
          {
            value: "privacy",
            label: t("priority.privacy"),
            hint: t("priority.privacyHint"),
          },
        ]}
        selected={answers.priority}
        onSelect={(priority) => onChange({ ...answers, priority })}
      />

      <Choice
        legend={t("wallet.question")}
        options={[
          { value: "yes", label: t("wallet.yes"), hint: t("wallet.yesHint") },
          { value: "no", label: t("wallet.no"), hint: t("wallet.noHint") },
        ]}
        selected={
          answers.hasWallet === null ? null : answers.hasWallet ? "yes" : "no"
        }
        onSelect={(value) =>
          onChange({ ...answers, hasWallet: value === "yes" })
        }
      />

      <p className="text-xs text-muted-foreground">{t("neverStored")}</p>

      <Button size="lg" onClick={onNext}>
        {t("next")}
      </Button>
    </>
  );
}

function Choice<Value extends string>({
  legend,
  options,
  selected,
  onSelect,
}: {
  legend: string;
  options: { value: Value; label: string; hint: string }[];
  selected: Value | null;
  onSelect: (value: Value) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected === option.value}
            onClick={() => onSelect(option.value)}
            className={cn(
              "flex flex-col gap-0.5 rounded-lg border p-3 text-left text-sm transition-colors",
              selected === option.value
                ? "border-primary bg-primary/5"
                : "hover:bg-muted/60",
            )}
          >
            <span className="font-medium">{option.label}</span>
            <span className="text-xs text-muted-foreground">{option.hint}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function ChooseMethod({
  suggested,
  onChoose,
}: {
  suggested: AuthMethod;
  onChoose: (method: AuthMethod) => void;
}) {
  const t = useTranslations("start.method");
  const names = useTranslations("auth.methods");

  return (
    <>
      <Heading title={t("title")} lead={t("lead")} />
      <div className="space-y-2">
        {AUTH_METHODS.map((method) => (
          <button
            key={method}
            type="button"
            onClick={() => onChoose(method)}
            className={cn(
              "flex w-full flex-col gap-1 rounded-lg border p-4 text-left transition-colors hover:bg-muted/60",
              method === suggested && "border-primary bg-primary/5",
            )}
          >
            <span className="flex flex-wrap items-center gap-2 font-medium">
              <ProviderIcon method={method} />
              {names(`${method}.name`)}
              {method === RECOMMENDED_METHOD ? (
                <Badge variant="secondary">{t("recommended")}</Badge>
              ) : null}
              {method === "web3" ? (
                <Badge variant="outline">{t("maxPrivacy")}</Badge>
              ) : null}
              {method === suggested ? <Badge>{t("suggested")}</Badge> : null}
            </span>
            <span className="text-sm text-muted-foreground">
              {t(`${method}.description`)}
            </span>
            <span className="text-xs text-muted-foreground">
              {t(`${method}.privacy`)}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

function Finish({ method }: { method: AuthMethod }) {
  const t = useTranslations("start.finish");

  if (method === "google") {
    return (
      <>
        <Heading title={t("google.title")} lead={t("google.lead")} />
        <GoogleSignIn returnTo="/start/" variant="default" />
      </>
    );
  }

  if (method === "web3") {
    return (
      <>
        <Heading title={t("web3.title")} lead={t("web3.lead")} />
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
          {t("web3.dedicated")}
        </p>
        <WalletSignIn variant="default" />
      </>
    );
  }

  return <EmailSignUp />;
}

function EmailSignUp() {
  const t = useTranslations("start.finish.email");
  const toastError = useToastError();
  const { locale } = useLocale();
  const [sentTo, setSentTo] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordFormValues) {
    const email = values.email.trim();
    const { error } = await getSupabase().auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: authCallbackUrl(PASSWORD_STEP_PATH),
        data: { locale },
      },
    });

    if (error) {
      toastError("sendEmail", error);
      return;
    }

    writeLastAuthMethod("email");
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div
        role="status"
        className="flex gap-2.5 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm"
      >
        <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-primary" />
        <div className="space-y-1">
          <p className="font-medium">{t("sentTitle")}</p>
          <p className="text-muted-foreground">
            {t("sentDetail", { email: sentTo })}
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Heading title={t("title")} lead={t("lead")} />
      <p className="rounded-lg border p-3 text-sm text-muted-foreground">
        {t("alias")}
      </p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <FormField
          label={t("label")}
          htmlFor="start-email"
          error={errors.email?.message}
        >
          <Input
            id="start-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </FormField>
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
          {t("send")}
        </Button>
      </form>
    </>
  );
}
