/*
 * The reads of the settings, already filtered by RLS. Large tables are paged,
 * since PostgREST stops at max_rows without saying so.
 */
import {
  type Currency,
  CURRENCY_COLUMNS,
  currencyRowSchema,
} from "@/features/settings/lib/currencies";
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
