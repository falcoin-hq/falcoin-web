/*
 * Signing in to an existing account: Google, a wallet, a passkey, or an email
 * and its password, plus the password reset and the second-factor challenge.
 * Creating an account happens in the funnel at /start.
 */
"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { Spinner } from "@/components/ui/spinner";
import { ChallengeCard } from "@/features/auth/components/challenge-card";
import { LoginShell } from "@/features/auth/components/login-shell";
import { ResetPasswordCard } from "@/features/auth/components/reset-password-card";
import { SignInCard } from "@/features/auth/components/sign-in-card";
import { useAuth } from "@/hooks/use-auth";
import { HOME_PATH } from "@/lib/paths";

export function LoginPage(): React.JSX.Element {
  const router = useRouter();
  const { session, isLoading, isPasswordRecovery, isMfaChallengeRequired } =
    useAuth();

  const isSignedIn =
    Boolean(session) && !isPasswordRecovery && !isMfaChallengeRequired;

  React.useEffect(() => {
    if (!isLoading && isSignedIn) router.replace(HOME_PATH);
  }, [isLoading, isSignedIn, router]);

  if (isLoading || isSignedIn) return <Spinner />;

  return (
    <LoginShell>
      {isPasswordRecovery ? <ResetPasswordCard /> : null}
      {!isPasswordRecovery && isMfaChallengeRequired ? <ChallengeCard /> : null}
      {!isPasswordRecovery && !isMfaChallengeRequired ? <SignInCard /> : null}
    </LoginShell>
  );
}
