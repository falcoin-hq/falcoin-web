/*
 * Ethereum wallets in the browser, found through EIP-6963 (each wallet
 * announces itself) with the older window.ethereum as a fallback, and the
 * Supabase sign-in that asks the chosen one to sign an EIP-4361 message.
 */
import { getSupabase } from "@/lib/supabase";

export type Eip1193Provider = {
  request: (args: { method: string; params?: unknown }) => Promise<unknown>;
};

export type WalletInfo = {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
};

export type DiscoveredWallet = { info: WalletInfo; provider: Eip1193Provider };

type AnnounceEvent = Event & { detail?: Partial<DiscoveredWallet> };

const ANNOUNCE_EVENT = "eip6963:announceProvider";
const REQUEST_EVENT = "eip6963:requestProvider";
export const DISCOVERY_WINDOW_MS = 300;

const INJECTED_WALLET_INFO: WalletInfo = {
  uuid: "injected",
  name: "Browser wallet",
  icon: "",
  rdns: "injected",
};

function isAnnouncedWallet(
  detail: Partial<DiscoveredWallet> | undefined,
): detail is DiscoveredWallet {
  return Boolean(
    detail?.info?.uuid && typeof detail.provider?.request === "function",
  );
}

function injectedProvider(): Eip1193Provider | null {
  const injected = (window as { ethereum?: Partial<Eip1193Provider> }).ethereum;
  return typeof injected?.request === "function"
    ? (injected as Eip1193Provider)
    : null;
}

export function discoverWallets(
  waitMs = DISCOVERY_WINDOW_MS,
): Promise<DiscoveredWallet[]> {
  return new Promise((resolve) => {
    const found = new Map<string, DiscoveredWallet>();

    const onAnnounce = (event: Event) => {
      const detail = (event as AnnounceEvent).detail;
      if (isAnnouncedWallet(detail)) found.set(detail.info.uuid, detail);
    };

    window.addEventListener(ANNOUNCE_EVENT, onAnnounce);
    window.dispatchEvent(new Event(REQUEST_EVENT));

    window.setTimeout(() => {
      window.removeEventListener(ANNOUNCE_EVENT, onAnnounce);
      const wallets = [...found.values()];
      const injected = injectedProvider();

      resolve(
        wallets.length === 0 && injected
          ? [{ info: INJECTED_WALLET_INFO, provider: injected }]
          : wallets,
      );
    }, waitMs);
  });
}

export async function signInWithWallet(
  provider: Eip1193Provider,
  statement: string,
): Promise<void> {
  const { error } = await getSupabase().auth.signInWithWeb3({
    chain: "ethereum",
    statement,
    wallet: provider as never,
  });

  if (error) throw error;
}
