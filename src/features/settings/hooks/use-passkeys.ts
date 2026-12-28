"use client";

import type { Passkey } from "@/features/settings/lib/passkeys";
import { fetchPasskeys } from "@/features/settings/lib/queries";
import { type ListResult, useList } from "@/hooks/use-list";

export function usePasskeys(): ListResult<Passkey> {
  return useList(fetchPasskeys);
}
