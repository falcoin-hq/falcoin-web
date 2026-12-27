import type { Currency, Profile } from "@/lib/queries";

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

export const CURRENCIES: Currency[] = [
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
];

export function profile(fields: Partial<Profile> = {}): Profile {
  return {
    id: "user-1",
    username: "WittyFalcon4821",
    email: "ada@example.test",
    role: "member",
    auth_providers: ["email"],
    base_currency_id: 1,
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
