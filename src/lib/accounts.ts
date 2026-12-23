/*
 * Tracked accounts, the money kind: their types, address shapes and amount
 * formatting. Their labels are messages under "accounts.types" and
 * "accounts.sources". The address patterns mirror public.address_is_valid(),
 * which is what actually refuses a malformed one; checking here only puts the
 * message next to the field.
 */
export const ACCOUNT_TYPES = ["bank", "crypto", "other"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const CRYPTO_SOURCES = ["manual", "exchange", "onchain"] as const;
export type CryptoSource = (typeof CRYPTO_SOURCES)[number];

export function isAccountType(value: string): value is AccountType {
  return (ACCOUNT_TYPES as readonly string[]).includes(value);
}

export function isCryptoSource(value: string): value is CryptoSource {
  return (CRYPTO_SOURCES as readonly string[]).includes(value);
}

export function isManualAccount(account: {
  type: string;
  source: string | null;
}): boolean {
  return !(
    account.type === "crypto" &&
    (account.source === "exchange" || account.source === "onchain")
  );
}

export function currencyKindFor(type: string): "fiat" | "crypto" {
  return type === "crypto" ? "crypto" : "fiat";
}

const ADDRESS_PATTERNS: Record<string, RegExp[]> = {
  ethereum: [/^0x[0-9a-f]{40}$/],
  bitcoin: [
    /^[13][1-9A-HJ-NP-Za-km-z]{25,34}$/,
    /^bc1[ac-hj-np-z02-9]{11,71}$/,
  ],
  xrpl: [/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/],
};

export function normalizeAddress(network: string, value: string): string {
  const trimmed = value.trim();

  if (network === "ethereum") return trimmed.toLowerCase();
  if (network === "bitcoin" && /^bc1/i.test(trimmed))
    return trimmed.toLowerCase();

  return trimmed;
}

export function isValidAddress(network: string, value: string): boolean {
  const patterns = ADDRESS_PATTERNS[network];
  if (!patterns) return false;

  const normalized = normalizeAddress(network, value);
  return patterns.some((pattern) => pattern.test(normalized));
}

export function shortenAddress(address: string, keep = 6): string {
  if (address.length <= keep * 2 + 1) return address;
  return `${address.slice(0, keep)}…${address.slice(-4)}`;
}

export type CurrencyLike = { key: string; kind: string; symbol: string };

export function formatMoney(
  amount: number | string | null | undefined,
  currency: CurrencyLike | string | null | undefined,
  locale: string,
): string {
  if (amount === null || amount === undefined || amount === "") return "—";

  const value = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(value)) return "—";

  const resolved =
    typeof currency === "string"
      ? {
          key: currency,
          kind: FIAT_CODES.has(currency) ? "fiat" : "crypto",
          symbol: currency,
        }
      : currency;

  if (!resolved)
    return new Intl.NumberFormat(locale, {
      maximumFractionDigits: 8,
    }).format(value);

  if (resolved.kind === "fiat" && FIAT_CODES.has(resolved.key)) {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: resolved.key,
      maximumFractionDigits: 2,
    }).format(value);
  }

  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 8 }).format(value)} ${resolved.symbol}`;
}

const FIAT_CODES: ReadonlySet<string> = new Set(
  Intl.supportedValuesOf("currency"),
);

export function currencyLabel(
  currency: CurrencyLike & { name: string; cmc_rank?: number | null },
): string {
  const base = `${currency.symbol === currency.key || currency.kind === "fiat" ? currency.key : currency.symbol} — ${currency.name}`;
  return currency.kind === "crypto" && currency.cmc_rank
    ? `${base} (#${currency.cmc_rank})`
    : base;
}
