/*
 * Which country the browser is calling from, read from Cloudflare's
 * /cdn-cgi/trace on the app's own origin. Nothing server-side can place an IP,
 * so the value is a claim reported by the client: count with it, never decide
 * anything with it. Outside Cloudflare the request fails and the country stays
 * unknown.
 */
import { readStoredValue, storeValue } from "@/lib/browser-storage";
import { z } from "@/lib/zod";

const CACHE_KEY = "app.country";

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

const countryCodeSchema = z.string().regex(/^[A-Z]{2}$/);

const cachedCountrySchema = z.object({
  code: countryCodeSchema,
  at: z.number(),
});

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function readCache(): string | null {
  const raw = readStoredValue(CACHE_KEY);
  if (!raw) return null;

  const cached = cachedCountrySchema.safeParse(parseJson(raw));
  if (!cached.success) return null;

  const isFresh = Date.now() - cached.data.at < CACHE_TTL_MS;
  return isFresh ? cached.data.code : null;
}

function writeCache(code: string): void {
  storeValue(CACHE_KEY, JSON.stringify({ code, at: Date.now() }));
}

export function parseTrace(body: string): string | null {
  const line = body
    .split("\n")
    .map((entry) => entry.split("="))
    .find(([key]) => key?.trim() === "loc");
  const code = countryCodeSchema.safeParse(line?.[1]?.trim().toUpperCase());

  return code.success && code.data !== "XX" ? code.data : null;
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
