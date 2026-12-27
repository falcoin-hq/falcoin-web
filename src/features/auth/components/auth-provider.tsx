/*
 * Fills the auth context for the whole app: the session, where its second
 * factor stands, the profile once it may be read, and sign-out. Failures are
 * kept for AuthFailureToasts to report.
 */
"use client";

import * as React from "react";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useCountryReport } from "@/features/auth/hooks/use-country-report";
import { useOwnProfile } from "@/features/auth/hooks/use-own-profile";
import { useSecondFactorRequirement } from "@/features/auth/hooks/use-second-factor-requirement";
import { endSession, isAuthConfigured } from "@/features/auth/lib/session";
import {
  AuthContext,
  type AuthContextValue,
  type AuthFailure,
} from "@/lib/auth-context";
import { hasRoleAtLeast } from "@/lib/roles";

export type AuthProviderProps = { children: React.ReactNode };

const CONFIG_ERROR =
  "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, then rebuild.";

function useFailure(): {
  failure: AuthFailure | null;
  report: (title: AuthFailure["title"], error: unknown) => void;
  dismiss: () => void;
} {
  const [failure, setFailure] = React.useState<AuthFailure | null>(null);
  const report = React.useCallback(
    (title: AuthFailure["title"], error: unknown) =>
      setFailure({ title, error }),
    [],
  );
  const dismiss = React.useCallback(() => setFailure(null), []);
  return { failure, report, dismiss };
}

export function AuthProvider({
  children,
}: AuthProviderProps): React.JSX.Element {
  const isConfigured = isAuthConfigured();
  const { failure, report, dismiss } = useFailure();
  const reportRestore = React.useCallback(
    (error: unknown) => report("restoreSession", error),
    [report],
  );
  const reportProfile = React.useCallback(
    (error: unknown) => report("loadProfile", error),
    [report],
  );

  const auth = useAuthSession(isConfigured, reportRestore);
  const userId = auth.session?.user.id ?? null;
  const secondFactor = useSecondFactorRequirement(
    auth.session?.access_token ?? null,
  );
  const own = useOwnProfile({
    userId,
    canRead: secondFactor.isKnown && !secondFactor.isRequired,
    onFailure: reportProfile,
  });
  useCountryReport(own.profile);

  const { endPasswordRecovery } = auth;
  const { forget } = own;
  const signOut = React.useCallback(async () => {
    try {
      await endSession();
      forget();
      endPasswordRecovery();
    } catch (error) {
      report("signOut", error);
    }
  }, [forget, endPasswordRecovery, report]);

  const isWaitingForProfile =
    userId !== null && !secondFactor.isRequired && !own.isLoaded;
  const role = own.profile?.role ?? null;

  const value = React.useMemo<AuthContextValue>(
    () => ({
      failure,
      dismissFailure: dismiss,
      isLoading:
        auth.isRestoring || !secondFactor.isKnown || isWaitingForProfile,
      session: auth.session,
      user: auth.session?.user ?? null,
      profile: own.profile,
      role,
      configError: isConfigured ? null : CONFIG_ERROR,
      isSuperadmin: hasRoleAtLeast(role, "superadmin"),
      isPasswordRecovery: auth.isPasswordRecovery,
      endPasswordRecovery,
      isMfaChallengeRequired: secondFactor.isRequired,
      refreshProfile: own.refresh,
      signOut,
    }),
    [
      failure,
      dismiss,
      auth.isRestoring,
      auth.session,
      auth.isPasswordRecovery,
      secondFactor.isKnown,
      secondFactor.isRequired,
      isWaitingForProfile,
      own.profile,
      own.refresh,
      role,
      isConfigured,
      endPasswordRecovery,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
