/*
 * The session, the profile and the assurance level, for the whole app.
 *
 * The profile is never read while a second-factor challenge is pending: at
 * aal1 an enrolled account is refused every row, and since the user id does
 * not change once the code is verified, an empty answer read then would be
 * kept for good. The country is reported by the browser and its failures are
 * ignored, since it is telemetry and no reason to interrupt a sign-in.
 */
"use client";

import * as React from "react";
import type { Session, User } from "@supabase/supabase-js";

import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { isPasswordRecoveryCallback } from "@/lib/auth-callback";
import { detectCountry } from "@/lib/country";
import type { Tables } from "@/lib/database.types";
import { assuranceState } from "@/lib/mfa";
import { profilesRepository } from "@/lib/repositories";
import { hasRoleAtLeast, type AppRole } from "@/lib/roles";

type Profile = Tables<"profiles">;

const ignoreTelemetryFailure = () => undefined;

export type AuthFailure = {
  title: "restoreSession" | "loadProfile" | "signOut";
  error: unknown;
};

export type AuthContextValue = {
  failure: AuthFailure | null;
  dismissFailure: () => void;
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: AppRole | null;
  configError: string | null;
  isSuperadmin: boolean;
  passwordRecovery: boolean;
  endPasswordRecovery: () => void;
  mfaChallengeRequired: boolean;
  refreshProfile: () => void;
  signOut: () => Promise<void>;
};

const CONFIG_ERROR =
  "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, then rebuild.";

export const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();

  const [session, setSession] = React.useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = React.useState(configured);
  const [profileEntry, setProfileEntry] = React.useState<{
    userId: string;
    profile: Profile | null;
  } | null>(null);
  const [profileReloads, setProfileReloads] = React.useState(0);
  const [failure, setFailure] = React.useState<AuthFailure | null>(null);
  const dismissFailure = React.useCallback(() => setFailure(null), []);
  const [passwordRecovery, setPasswordRecovery] = React.useState(
    isPasswordRecoveryCallback,
  );

  React.useEffect(() => {
    if (!configured) return;

    const supabase = getSupabase();
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setFailure({ title: "restoreSession", error });
        setSession(data.session ?? null);
        setSessionLoading(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setFailure({ title: "restoreSession", error });
        setSessionLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        setSession(nextSession);
        if (event === "PASSWORD_RECOVERY") setPasswordRecovery(true);
      },
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [configured]);

  const userId = session?.user.id ?? null;
  const accessToken = session?.access_token ?? null;

  const [assurance, setAssurance] = React.useState<{
    token: string;
    required: boolean;
  } | null>(null);

  React.useEffect(() => {
    if (!accessToken) return;

    let active = true;

    void assuranceState()
      .then((state) => {
        if (active) {
          setAssurance({
            token: accessToken,
            required: state.challengeRequired,
          });
        }
      })
      .catch(() => {
        if (active) {
          setAssurance({ token: accessToken, required: false });
        }
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  const assuranceForToken =
    accessToken && assurance?.token === accessToken ? assurance : null;
  const assuranceKnown = !accessToken || assuranceForToken !== null;

  const mfaChallengeRequired = assuranceForToken?.required ?? false;

  React.useEffect(() => {
    if (!userId || !assuranceKnown || mfaChallengeRequired) return;

    let active = true;

    getSupabase()
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setFailure({ title: "loadProfile", error });
        setProfileEntry({ userId, profile: data ?? null });
      });

    return () => {
      active = false;
    };
  }, [userId, assuranceKnown, mfaChallengeRequired, profileReloads]);

  const profileCountry = profileEntry?.profile?.last_country ?? null;
  const profileId = profileEntry?.profile?.id ?? null;

  React.useEffect(() => {
    if (!profileId) return;

    let active = true;

    void detectCountry()
      .then((code) => {
        if (!active || !code || code === profileCountry) return;
        return profilesRepository.setCountry(profileId, code);
      })
      .catch(ignoreTelemetryFailure);

    return () => {
      active = false;
    };
  }, [profileId, profileCountry]);

  const signOut = React.useCallback(async () => {
    try {
      const { error } = await getSupabase().auth.signOut();
      if (error) throw error;
      setProfileEntry(null);
      setPasswordRecovery(false);
    } catch (error) {
      setFailure({ title: "signOut", error });
    }
  }, []);

  const endPasswordRecovery = React.useCallback(() => {
    setPasswordRecovery(false);
  }, []);

  const refreshProfile = React.useCallback(() => {
    setProfileReloads((count) => count + 1);
  }, []);

  const profileLoaded = profileEntry?.userId === userId;
  const profile = profileLoaded ? (profileEntry?.profile ?? null) : null;
  const role = (profile?.role as AppRole | undefined) ?? null;

  const value = React.useMemo<AuthContextValue>(
    () => ({
      failure,
      dismissFailure,
      loading:
        sessionLoading ||
        !assuranceKnown ||
        (Boolean(userId) && !mfaChallengeRequired && !profileLoaded),
      session,
      user: session?.user ?? null,
      profile,
      role,
      configError: configured ? null : CONFIG_ERROR,
      isSuperadmin: hasRoleAtLeast(role, "superadmin"),
      passwordRecovery,
      endPasswordRecovery,
      mfaChallengeRequired,
      refreshProfile,
      signOut,
    }),
    [
      failure,
      dismissFailure,
      sessionLoading,
      userId,
      profileLoaded,
      assuranceKnown,
      session,
      profile,
      role,
      configured,
      passwordRecovery,
      endPasswordRecovery,
      mfaChallengeRequired,
      refreshProfile,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an <AuthProvider>.");
  }
  return context;
}
