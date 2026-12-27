/*
 * Ethereum wallets in the browser, found through EIP-6963 (each wallet
 * announces itself) with the older window.ethereum as a fallback, and the
 * Supabase sign-in that asks the chosen one to sign an EIP-4361 message.
 * What a page receives from an extension is parsed before use.
 */
import type { EthereumWallet } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase";
import { z } from "@/lib/zod";

const ANNOUNCE_EVENT = "eip6963:announceProvider";
const REQUEST_EVENT = "eip6963:requestProvider";
const DISCOVERY_WINDOW_MS = 300;

function isEthereumWallet(value: unknown): value is EthereumWallet {
  return (
    typeof value === "object" &&
    value !== null &&
    "request" in value &&
    typeof value.request === "function"
  );
}

const providerSchema = z.custom<EthereumWallet>(isEthereumWallet);

const announcedWalletSchema = z.object({
  info: z.object({
    uuid: z.string().min(1),
    name: z.string().catch(""),
    icon: z.string().catch(""),
  }),
  provider: providerSchema,
});

export type DiscoveredWallet = z.infer<typeof announcedWalletSchema>;

const INJECTED_WALLET_INFO: DiscoveredWallet["info"] = {
  uuid: "injected",
  name: "Browser wallet",
  icon: "",
};

function announcedWalletOf(event: Event): DiscoveredWallet | null {
  const detail = "detail" in event ? event.detail : undefined;
  const parsed = announcedWalletSchema.safeParse(detail);
  return parsed.success ? parsed.data : null;
}

function injectedWallets(): DiscoveredWallet[] {
  const injected = "ethereum" in window ? window.ethereum : undefined;
  const provider = providerSchema.safeParse(injected);
  return provider.success
    ? [{ info: INJECTED_WALLET_INFO, provider: provider.data }]
    : [];
}

export function discoverWallets(
  waitMs = DISCOVERY_WINDOW_MS,
): Promise<DiscoveredWallet[]> {
  return new Promise((resolve) => {
    const found = new Map<string, DiscoveredWallet>();

    const handleAnnounce = (event: Event): void => {
      const wallet = announcedWalletOf(event);
      if (wallet) found.set(wallet.info.uuid, wallet);
    };

    window.addEventListener(ANNOUNCE_EVENT, handleAnnounce);
    window.dispatchEvent(new Event(REQUEST_EVENT));

    window.setTimeout(() => {
      window.removeEventListener(ANNOUNCE_EVENT, handleAnnounce);
      const wallets = [...found.values()];
      resolve(wallets.length === 0 ? injectedWallets() : wallets);
    }, waitMs);
  });
}

export async function signInWithWallet(
  provider: EthereumWallet,
  statement: string,
): Promise<void> {
  const { error } = await getSupabase().auth.signInWithWeb3({
    chain: "ethereum",
    statement,
    wallet: provider,
  });

  if (error) throw error;
}
