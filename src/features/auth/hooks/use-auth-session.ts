/*
 * The session restored on startup and followed afterwards, and whether it
 * came from a password reset link, which keeps the visitor on the reset form
 * until a new password is set.
 */
"use client";

import type { Session } from "@supabase/supabase-js";
import * as React from "react";

import { followSession, restoreSession } from "@/features/auth/lib/session";
import { isPasswordRecoveryCallback } from "@/lib/auth-callback";

export type AuthSession = {
  session: Session | null;
  isRestoring: boolean;
  isPasswordRecovery: boolean;
  endPasswordRecovery: () => void;
};

export function useAuthSession(
  isConfigured: boolean,
  onRestoreFailure: (error: unknown) => void,
): AuthSession {
  const [session, setSession] = React.useState<Session | null>(null);
  const [isRestoring, setIsRestoring] = React.useState(isConfigured);
  const [isPasswordRecovery, setIsPasswordRecovery] = React.useState(
    isPasswordRecoveryCallback,
  );

  React.useEffect(() => {
    if (!isConfigured) return;

    let isActive = true;

    restoreSession()
      .then((restored) => {
        if (!isActive) return;
        if (restored.error) onRestoreFailure(restored.error);
        setSession(restored.session);
        setIsRestoring(false);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        onRestoreFailure(error);
        setIsRestoring(false);
      });

    const stopFollowing = followSession((event, nextSession) => {
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") setIsPasswordRecovery(true);
    });

    return () => {
      isActive = false;
      stopFollowing();
    };
  }, [isConfigured, onRestoreFailure]);

  const endPasswordRecovery = React.useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  return { session, isRestoring, isPasswordRecovery, endPasswordRecovery };
}
