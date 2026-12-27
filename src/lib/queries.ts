/*
 * Every read the app makes, already filtered by RLS. Large tables are paged,
 * since PostgREST stops at max_rows without saying so.
 */
import { getSupabase } from "@/lib/supabase";
import type { Tables } from "@/lib/database.types";

export type Profile = Tables<"profiles">;
export type Currency = Tables<"currencies">;

async function fetchAll<Row>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: Row[] | null; error: unknown }>,
  size = 1000,
): Promise<Row[]> {
  const rows: Row[] = [];

  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < size) return rows;
  }
}

export async function fetchCurrencies(): Promise<Currency[]> {
  return fetchAll((from, to) =>
    getSupabase()
      .from("currencies")
      .select("*")
      .order("kind", { ascending: false })
      .order("cmc_rank", { ascending: true, nullsFirst: false })
      .order("name")
      .range(from, to),
  );
}
