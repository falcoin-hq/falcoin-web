/*
 * Every read the app makes, already filtered by RLS. The owner filters keep
 * these pages to the signed-in person's own rows even for a reader the
 * policies let see more. Large tables are paged, since PostgREST stops at
 * max_rows without saying so.
 */
import { getSupabase } from "@/lib/supabase";
import type { Tables } from "@/lib/database.types";

export type Profile = Tables<"profiles">;
export type Address = Tables<"addresses">;
export type CurrencyRef = Pick<
  Tables<"currencies">,
  "id" | "key" | "kind" | "symbol" | "name" | "decimals"
>;
export type Holding = Tables<"holdings"> & { currency: CurrencyRef };
export type Currency = Tables<"currencies">;
export type CurrencyQuote = Tables<"currency_quotes"> & {
  currency: Pick<Tables<"currencies">, "id" | "key" | "kind" | "symbol">;
};
export type Exchange = Tables<"exchanges">;
export type Network = Tables<"networks">;
export type TransactionType = Tables<"transaction_types">;
export type Account = Tables<"accounts"> & {
  holdings: Holding[];
  addresses: Address[];
};
export type AddressRow = Address & {
  account: Pick<
    Tables<"accounts">,
    "id" | "name" | "type" | "source" | "network_code"
  >;
};
export type TransactionRow = Tables<"transactions"> & {
  account: Pick<Tables<"accounts">, "id" | "name" | "type" | "source">;
  sent_currency: CurrencyRef | null;
  received_currency: CurrencyRef | null;
  fee_currency: CurrencyRef | null;
};

export type AccountCatalog = {
  currencies: Currency[];
  exchanges: Exchange[];
  networks: Network[];
  transactionTypes: TransactionType[];
};

const CURRENCY_REF = "id, key, kind, symbol, name, decimals";

export async function fetchAccounts(ownerId: string): Promise<Account[]> {
  const { data, error } = await getSupabase()
    .from("accounts")
    .select(
      `*, holdings(*, currency:currencies!inner(${CURRENCY_REF})), addresses(*)`,
    )
    .eq("user_id", ownerId)
    .order("created_at", { ascending: true })
    .order("created_at", { referencedTable: "holdings", ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function fetchAccount(id: string): Promise<Account | null> {
  const { data, error } = await getSupabase()
    .from("accounts")
    .select(
      `*, holdings(*, currency:currencies!inner(${CURRENCY_REF})), addresses(*)`,
    )
    .eq("id", id)
    .order("created_at", { referencedTable: "holdings", ascending: true })
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function fetchAddresses(ownerId: string): Promise<AddressRow[]> {
  const { data, error } = await getSupabase()
    .from("addresses")
    .select("*, account:accounts!inner(id, name, type, source, network_code)")
    .eq("user_id", ownerId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function fetchTransactions(
  ownerId: string,
): Promise<TransactionRow[]> {
  const { data, error } = await getSupabase()
    .from("transactions")
    .select(
      `*, account:accounts!transactions_account_id_user_id_fkey!inner(id, name, type, source),
       sent_currency:currencies!transactions_sent_currency_id_fkey(${CURRENCY_REF}),
       received_currency:currencies!transactions_received_currency_id_fkey(${CURRENCY_REF}),
       fee_currency:currencies!transactions_fee_currency_id_fkey(${CURRENCY_REF})`,
    )
    .eq("user_id", ownerId)
    .order("occurred_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function fetchQuotes(): Promise<CurrencyQuote[]> {
  return fetchAll((from, to) =>
    getSupabase()
      .from("currency_quotes")
      .select("*, currency:currencies!inner(id, key, kind, symbol)")
      .order("currency_id")
      .range(from, to),
  );
}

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

async function rowsOf<Row>(
  query: PromiseLike<{ data: Row[] | null; error: unknown }>,
): Promise<Row[]> {
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function fetchAccountCatalog(): Promise<AccountCatalog> {
  const supabase = getSupabase();

  const [currencies, exchanges, networks, transactionTypes] = await Promise.all(
    [
      fetchAll((from, to) =>
        supabase
          .from("currencies")
          .select("*")
          .order("kind", { ascending: false })
          .order("cmc_rank", { ascending: true, nullsFirst: false })
          .order("name")
          .range(from, to),
      ),
      rowsOf(supabase.from("exchanges").select("*").order("name")),
      rowsOf(supabase.from("networks").select("*").order("name")),
      rowsOf(
        supabase.from("transaction_types").select("*").order("sort_order"),
      ),
    ],
  );

  return { currencies, exchanges, networks, transactionTypes };
}
