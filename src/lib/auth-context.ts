/*
 * What the whole app knows about the visitor: the session, the profile and
 * where the sign-in stands. AuthProvider fills it, useAuth reads it.
 */
import type { Session, User } from "@supabase/supabase-js";
import * as React from "react";

import type { Profile } from "@/lib/profile";
import type { AppRole } from "@/lib/roles";

export type AuthFailure = {
  title: "restoreSession" | "loadProfile" | "signOut";
  error: unknown;
};

export type AuthContextValue = {
  failure: AuthFailure | null;
  dismissFailure: () => void;
  isLoading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: AppRole | null;
  configError: string | null;
  isSuperadmin: boolean;
  isPasswordRecovery: boolean;
  endPasswordRecovery: () => void;
  isMfaChallengeRequired: boolean;
  refreshProfile: () => void;
  signOut: () => Promise<void>;
};

export const AuthContext = React.createContext<AuthContextValue | null>(null);
