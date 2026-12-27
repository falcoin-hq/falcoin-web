/*
 * The profile of the signed-in account, read only once the session may read
 * it: at aal1 an account with a second factor is refused every row, and since
 * the user id does not change once the factor is answered, an empty answer
 * read then would be kept for good.
 */
"use client";

import * as React from "react";

import { fetchOwnProfile } from "@/features/auth/lib/queries";
import type { Profile } from "@/lib/profile";

type ProfileForUser = { userId: string; profile: Profile | null };

export type OwnProfileRequest = {
  userId: string | null;
  canRead: boolean;
  onFailure: (error: unknown) => void;
};

export type OwnProfile = {
  profile: Profile | null;
  isLoaded: boolean;
  refresh: () => void;
  forget: () => void;
};

export function useOwnProfile({
  userId,
  canRead,
  onFailure,
}: OwnProfileRequest): OwnProfile {
  const [entry, setEntry] = React.useState<ProfileForUser | null>(null);
  const [reloads, setReloads] = React.useState(0);

  React.useEffect(() => {
    if (!userId || !canRead) return;

    let isActive = true;
    const settle = (profile: Profile | null, failure: unknown[]): void => {
      if (!isActive) return;
      for (const error of failure) onFailure(error);
      setEntry({ userId, profile });
    };

    fetchOwnProfile(userId).then(
      (profile) => settle(profile, []),
      (error: unknown) => settle(null, [error]),
    );

    return () => {
      isActive = false;
    };
  }, [userId, canRead, onFailure, reloads]);

  const refresh = React.useCallback(() => setReloads((count) => count + 1), []);
  const forget = React.useCallback(() => setEntry(null), []);
  const isLoaded = entry !== null && entry.userId === userId;

  return {
    profile: isLoaded ? entry.profile : null,
    isLoaded,
    refresh,
    forget,
  };
}
