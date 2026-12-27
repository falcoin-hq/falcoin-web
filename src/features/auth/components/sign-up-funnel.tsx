/*
 * The sign-up funnel: what Falcoin is, how it protects you, two questions
 * whose answers stay in this page, then the way in that suits you. A visitor
 * who is already signed in goes straight home.
 */
"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { Spinner } from "@/components/ui/spinner";
import { FinishStep } from "@/features/auth/components/finish-step";
import { FunnelFooter } from "@/features/auth/components/funnel-footer";
import { FunnelProgress } from "@/features/auth/components/funnel-progress";
import { FunnelShell } from "@/features/auth/components/funnel-shell";
import { HowItWorksStep } from "@/features/auth/components/how-it-works-step";
import { MethodStep } from "@/features/auth/components/method-step";
import { QuestionsStep } from "@/features/auth/components/questions-step";
import { WelcomeStep } from "@/features/auth/components/welcome-step";
import {
  type Answers,
  nextStep,
  NO_ANSWERS,
  previousStep,
  type Step,
  suggestedMethod,
} from "@/features/auth/lib/sign-up-steps";
import { useAuth } from "@/hooks/use-auth";
import type { AuthMethod } from "@/lib/auth-methods";
import { HOME_PATH } from "@/lib/paths";

export function SignUpFunnel(): React.JSX.Element {
  const router = useRouter();
  const { session, isLoading } = useAuth();
  const [step, setStep] = React.useState<Step>("welcome");
  const [answers, setAnswers] = React.useState<Answers>(NO_ANSWERS);
  const [method, setMethod] = React.useState<AuthMethod | null>(null);

  React.useEffect(() => {
    if (!isLoading && session) router.replace(HOME_PATH);
  }, [isLoading, session, router]);

  if (isLoading || session) return <Spinner />;

  const goForward = (): void => setStep(nextStep(step));

  return (
    <FunnelShell>
      <FunnelProgress step={step} />

      {step === "welcome" ? <WelcomeStep onNext={goForward} /> : null}
      {step === "how" ? <HowItWorksStep onNext={goForward} /> : null}
      {step === "questions" ? (
        <QuestionsStep
          answers={answers}
          onChange={setAnswers}
          onNext={goForward}
        />
      ) : null}
      {step === "method" ? (
        <MethodStep
          suggested={suggestedMethod(answers)}
          onChoose={(chosen) => {
            setMethod(chosen);
            goForward();
          }}
        />
      ) : null}
      {step === "finish" && method ? <FinishStep method={method} /> : null}

      <FunnelFooter
        canGoBack={step !== "welcome"}
        onBack={() => setStep(previousStep(step))}
      />
    </FunnelShell>
  );
}
