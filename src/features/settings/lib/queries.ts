/*
 * The reads of the settings, already filtered by RLS. Large tables are paged,
 * since PostgREST stops at max_rows without saying so. Passkeys come from
 * Supabase Auth, which only lists the signed-in account's own.
 */
import {
  type Currency,
  CURRENCY_COLUMNS,
  currencyRowSchema,
} from "@/features/settings/lib/currencies";
import { type Passkey, passkeySchema } from "@/features/settings/lib/passkeys";
import { getSupabase } from "@/lib/supabase";
import { z } from "@/lib/zod";

const PAGE_SIZE = 1000;

type Page = PromiseLike<{ data: unknown[] | null; error: unknown }>;

async function fetchAll(
  page: (from: number, to: number) => Page,
): Promise<unknown[]> {
  const rows: unknown[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

export async function fetchCurrencies(): Promise<Currency[]> {
  const rows = await fetchAll((from, to) =>
    getSupabase()
      .from("currencies")
      .select(CURRENCY_COLUMNS)
      .order("kind", { ascending: false })
      .order("cmc_rank", { ascending: true, nullsFirst: false })
      .order("name")
      .range(from, to),
  );
  return z.array(currencyRowSchema).parse(rows);
}

export async function fetchPasskeys(): Promise<Passkey[]> {
  const { data, error } = await getSupabase().auth.passkey.list();
  if (error) throw error;
  return z.array(passkeySchema).parse(data);
}
