"use client";

import type { Factor } from "@supabase/supabase-js";

import { type ListResult, useList } from "@/hooks/use-list";
import { listVerifiedFactors } from "@/lib/mfa/factors";

export function useVerifiedFactors(): ListResult<Factor> {
  return useList(listVerifiedFactors);
}
