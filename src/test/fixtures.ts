import type { Currency } from "@/features/settings/lib/currencies";
import type { Profile } from "@/lib/profile";

const STAMP = "2026-09-26T12:00:00.000Z";

export function currency(
  fields: Partial<Currency> & Pick<Currency, "id" | "key" | "kind">,
): Currency {
  return {
    name: fields.key,
    symbol: fields.key,
    cmc_rank: null,
    delisted_at: null,
    ...fields,
  };
}

export const CURRENCIES: Currency[] = [
  currency({ id: 1, key: "EUR", kind: "fiat", name: "Euro", symbol: "€" }),
  currency({ id: 2, key: "USD", kind: "fiat", name: "US dollar", symbol: "$" }),
  currency({
    id: 31,
    key: "bitcoin",
    kind: "crypto",
    name: "Bitcoin",
    symbol: "BTC",
    cmc_rank: 1,
  }),
  currency({
    id: 900,
    key: "gensyn",
    kind: "crypto",
    name: "Gensyn",
    symbol: "AI",
    cmc_rank: 596,
  }),
  currency({
    id: 902,
    key: "sleepless-ai",
    kind: "crypto",
    name: "Sleepless AI",
    symbol: "AI",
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
    email_confirmed_at: STAMP,
    last_country: null,
    last_seen_at: null,
    mfa_enabled: false,
    mfa_prompted_at: STAMP,
    created_at: STAMP,
    ...fields,
  };
}
