/*
 * Which country the browser is calling from, read from Cloudflare's
 * /cdn-cgi/trace on the app's own origin. Nothing server-side can place an IP,
 * so the value is a claim reported by the client: count with it, never decide
 * anything with it. Outside Cloudflare the request fails and the country stays
 * unknown.
 */
const CACHE_KEY = "app.country";

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

type Cached = { code: string; at: number };

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function readCache(): string | null {
  const raw = storage()?.getItem(CACHE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Cached;
    const fresh = Date.now() - parsed.at < CACHE_TTL_MS;
    return fresh && isCountryCode(parsed.code) ? parsed.code : null;
  } catch {
    return null;
  }
}

function writeCache(code: string): void {
  const entry: Cached = { code, at: Date.now() };
  storage()?.setItem(CACHE_KEY, JSON.stringify(entry));
}

function isCountryCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z]{2}$/.test(value);
}

export function parseTrace(body: string): string | null {
  for (const line of body.split("\n")) {
    const [key, value] = line.split("=");
    if (key?.trim() === "loc") {
      const code = value?.trim().toUpperCase();
      if (isCountryCode(code) && code !== "XX") return code;
      return null;
    }
  }
  return null;
}

export async function detectCountry(): Promise<string | null> {
  const cached = readCache();
  if (cached) return cached;

  try {
    const response = await fetch("/cdn-cgi/trace", {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) return null;

    const code = parseTrace(await response.text());
    if (code) writeCache(code);
    return code;
  } catch {
    return null;
  }
}

export function clearCountryCache(): void {
  storage()?.removeItem(CACHE_KEY);
}
