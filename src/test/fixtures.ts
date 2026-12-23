import type {
  Account,
  AccountCatalog,
  Address,
  Currency,
  CurrencyQuote,
  CurrencyRef,
  Holding,
  Profile,
  TransactionRow,
} from "@/lib/queries";

export const STAMP = "2026-09-26T12:00:00.000Z";

export function currency(
  fields: Partial<Currency> & Pick<Currency, "id" | "key" | "kind">,
): Currency {
  const crypto = fields.kind === "crypto";
  return {
    name: fields.key,
    symbol: fields.key,
    decimals: crypto ? 8 : 2,
    cmc_id: null,
    cmc_rank: null,
    listed_at: crypto ? STAMP : null,
    delisted_at: null,
    created_at: STAMP,
    updated_at: STAMP,
    ...fields,
  };
}

export const CATALOG: AccountCatalog = {
  currencies: [
    currency({ id: 1, key: "EUR", kind: "fiat", name: "Euro", symbol: "€" }),
    currency({
      id: 2,
      key: "USD",
      kind: "fiat",
      name: "US dollar",
      symbol: "$",
    }),
    currency({
      id: 31,
      key: "bitcoin",
      kind: "crypto",
      name: "Bitcoin",
      symbol: "BTC",
      cmc_id: 1,
      cmc_rank: 1,
    }),
    currency({
      id: 32,
      key: "ethereum",
      kind: "crypto",
      name: "Ethereum",
      symbol: "ETH",
      cmc_id: 1027,
      cmc_rank: 2,
    }),
    currency({
      id: 900,
      key: "gensyn",
      kind: "crypto",
      name: "Gensyn",
      symbol: "AI",
      cmc_id: 39883,
      cmc_rank: 596,
    }),
    currency({
      id: 902,
      key: "sleepless-ai",
      kind: "crypto",
      name: "Sleepless AI",
      symbol: "AI",
      cmc_id: 28846,
      cmc_rank: 894,
    }),
  ],
  exchanges: [
    { code: "binance", name: "Binance", created_at: STAMP, updated_at: STAMP },
  ],
  networks: [
    {
      code: "ethereum",
      name: "Ethereum",
      native_currency_id: 32,
      created_at: STAMP,
      updated_at: STAMP,
    },
  ],
  transactionTypes: [
    {
      code: "uncategorized",
      label: "Uncategorized",
      description: "",
      flow: "none",
      sort_order: 999,
      created_at: STAMP,
      updated_at: STAMP,
    },
    {
      code: "self_transfer",
      label: "Own transfer",
      description: "",
      flow: "internal",
      sort_order: 60,
      created_at: STAMP,
      updated_at: STAMP,
    },
  ],
};

export function byKey(key: string): CurrencyRef {
  const found = CATALOG.currencies.find((entry) => entry.key === key);
  if (!found) throw new Error(`No fixture currency ${key}`);
  const { id, kind, symbol, name, decimals } = found;
  return { id, key, kind, symbol, name, decimals };
}

export const EUR = byKey("EUR");
export const USD = byKey("USD");
export const BITCOIN = byKey("bitcoin");

export function holding(fields: Partial<Holding> = {}): Holding {
  return {
    id: "holding-1",
    user_id: "user-1",
    account_id: "account-1",
    name: null,
    currency_id: EUR.id,
    currency: EUR,
    amount: 100,
    is_liquid: true,
    created_at: STAMP,
    updated_at: STAMP,
    ...fields,
  };
}

export function address(fields: Partial<Address> = {}): Address {
  return {
    id: "address-1",
    user_id: "user-1",
    account_id: "account-1",
    network_code: "ethereum",
    address: "0x52908400098527886e0f7030069857d2e4169ee7",
    label: null,
    created_at: STAMP,
    updated_at: STAMP,
    ...fields,
  };
}

export function account(fields: Partial<Account> = {}): Account {
  return {
    id: "account-1",
    user_id: "user-1",
    name: "Current account",
    type: "bank",
    source: null,
    exchange_code: null,
    network_code: null,
    created_at: STAMP,
    updated_at: STAMP,
    holdings: [],
    addresses: [],
    ...fields,
  };
}

export function transaction(
  fields: Partial<TransactionRow> = {},
): TransactionRow {
  return {
    id: "transaction-1",
    user_id: "user-1",
    account_id: "account-1",
    type_code: "uncategorized",
    occurred_at: STAMP,
    external_id: null,
    tx_hash: null,
    network_code: null,
    from_address: null,
    to_address: null,
    counterparty_account_id: null,
    sent_amount: null,
    sent_currency_id: null,
    sent_currency: null,
    received_amount: 1,
    received_currency_id: BITCOIN.id,
    received_currency: BITCOIN,
    fee_amount: null,
    fee_currency_id: null,
    fee_currency: null,
    note: null,
    created_at: STAMP,
    updated_at: STAMP,
    account: {
      id: "account-1",
      name: "Binance",
      type: "crypto",
      source: "exchange",
    },
    ...fields,
  };
}

export function profile(fields: Partial<Profile> = {}): Profile {
  return {
    id: "user-1",
    username: "WittyFalcon4821",
    email: "ada@example.test",
    role: "member",
    auth_providers: ["email"],
    base_currency_id: EUR.id,
    base_currency_kind: "fiat",
    blocked_at: null,
    email_confirmed_at: STAMP,
    last_browser: null,
    last_country: null,
    last_device_type: null,
    last_ip: null,
    last_os: null,
    last_seen_at: null,
    last_user_agent: null,
    mfa_enabled: false,
    mfa_prompted_at: STAMP,
    created_at: STAMP,
    updated_at: STAMP,
    ...fields,
  };
}

export function quote(
  entry: Pick<Currency, "id" | "key" | "kind" | "symbol">,
  usd_value: number,
  fetched_at = STAMP,
): CurrencyQuote {
  return {
    currency_id: entry.id,
    usd_value,
    fetched_at,
    change_24h_pct: null,
    change_7d_pct: null,
    change_30d_pct: null,
    market_cap_usd: null,
    volume_24h_usd: null,
    source_updated_at: null,
    created_at: STAMP,
    updated_at: STAMP,
    currency: {
      id: entry.id,
      key: entry.key,
      kind: entry.kind,
      symbol: entry.symbol,
    },
  };
}
