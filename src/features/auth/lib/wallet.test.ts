import type { EthereumWallet } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  type DiscoveredWallet,
  discoverWallets,
  signInWithWallet,
} from "@/features/auth/lib/wallet";
import { fakeSupabase } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

function announceOnRequest(...wallets: unknown[]) {
  const answer = () => {
    for (const detail of wallets) {
      window.dispatchEvent(
        Object.assign(new Event("eip6963:announceProvider"), { detail }),
      );
    }
  };
  window.addEventListener("eip6963:requestProvider", answer);
  return () => window.removeEventListener("eip6963:requestProvider", answer);
}

const provider = (): EthereumWallet =>
  ({ request: vi.fn() }) as unknown as EthereumWallet;

afterEach(() => {
  delete (window as { ethereum?: unknown }).ethereum;
});

describe("discoverWallets", () => {
  it("collects every wallet that announces itself, once each", async () => {
    const metamask: DiscoveredWallet = {
      info: { uuid: "a", name: "MetaMask", icon: "" },
      provider: provider(),
    };
    const rabby: DiscoveredWallet = {
      info: { uuid: "b", name: "Rabby", icon: "" },
      provider: provider(),
    };
    const stop = announceOnRequest(metamask, rabby, metamask);

    const found = await discoverWallets(0);
    stop();

    expect(found.map((wallet) => wallet.info.name)).toEqual([
      "MetaMask",
      "Rabby",
    ]);
  });

  it("ignores announcements that are not wallets", async () => {
    const stop = announceOnRequest(
      undefined,
      { info: { uuid: "x" } },
      { info: {}, provider: provider() },
    );

    expect(await discoverWallets(0)).toEqual([]);
    stop();
  });

  it("ignores an announcement that carries no detail at all", async () => {
    const answer = (): void => {
      window.dispatchEvent(new Event("eip6963:announceProvider"));
    };
    window.addEventListener("eip6963:requestProvider", answer);

    expect(await discoverWallets(0)).toEqual([]);
    window.removeEventListener("eip6963:requestProvider", answer);
  });

  it("falls back on the injected wallet of an older extension", async () => {
    const injected = provider();
    (window as { ethereum?: unknown }).ethereum = injected;

    const [found] = await discoverWallets(0);

    expect(found?.provider).toBe(injected);
    expect(found?.info.uuid).toBe("injected");
  });

  it("prefers announced wallets over the injected one", async () => {
    (window as { ethereum?: unknown }).ethereum = provider();
    const stop = announceOnRequest({
      info: { uuid: "a", name: "MetaMask", icon: "" },
      provider: provider(),
    });

    const found = await discoverWallets(0);
    stop();

    expect(found.map((wallet) => wallet.info.uuid)).toEqual(["a"]);
  });

  it("finds nothing in a browser without any wallet", async () => {
    (window as { ethereum?: unknown }).ethereum = { notAWallet: true };
    expect(await discoverWallets(0)).toEqual([]);
  });

  it("waits a moment by default for slow wallets to answer", async () => {
    vi.useFakeTimers();
    const pending = discoverWallets();
    await vi.advanceTimersByTimeAsync(300);
    expect(await pending).toEqual([]);
    vi.useRealTimers();
  });
});

describe("signInWithWallet", () => {
  it("asks Supabase to sign in on Ethereum with the given wallet", async () => {
    const wallet = provider();
    await signInWithWallet(wallet, "Sign in to Falcoin.");

    expect(fakeSupabase.auth.signInWithWeb3).toHaveBeenCalledWith({
      chain: "ethereum",
      statement: "Sign in to Falcoin.",
      wallet,
    });
  });

  it("throws what Supabase refused", async () => {
    const refusal = { code: "web3_signature_invalid" };
    fakeSupabase.auth.signInWithWeb3.mockResolvedValue({
      data: null,
      error: refusal,
    });

    await expect(signInWithWallet(provider(), "x")).rejects.toBe(refusal);
  });
});
