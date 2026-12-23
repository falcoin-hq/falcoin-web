import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearCountryCache, detectCountry, parseTrace } from "@/lib/country";

const TRACE = [
  "fl=123abc",
  "h=example.com",
  "ip=203.0.113.4",
  "ts=1755000000.123",
  "visit_scheme=https",
  "uag=Mozilla/5.0",
  "colo=CDG",
  "loc=FR",
  "tls=TLSv1.3",
].join("\n");

beforeEach(() => {
  window.localStorage.clear();
  clearCountryCache();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("parseTrace", () => {
  it("finds the country in Cloudflare's key=value body", () => {
    expect(parseTrace(TRACE)).toBe("FR");
  });

  it("does not care where in the body it sits", () => {
    expect(parseTrace("loc=JP")).toBe("JP");
    expect(parseTrace("a=1\nb=2\nloc=DE\n")).toBe("DE");
  });

  it("treats XX as the absence of an answer", () => {
    expect(parseTrace("loc=XX")).toBeNull();
  });

  it("rejects anything that is not a two-letter code", () => {
    expect(parseTrace("loc=FRANCE")).toBeNull();
    expect(parseTrace("loc=")).toBeNull();
    expect(parseTrace("colo=CDG")).toBeNull();
    expect(parseTrace("")).toBeNull();
  });
});

describe("detectCountry", () => {
  function respondWith(body: string, ok = true) {
    return vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok,
      text: async () => body,
    } as Response);
  }

  it("asks Cloudflare on its own origin", async () => {
    const fetchSpy = respondWith(TRACE);

    expect(await detectCountry()).toBe("FR");
    expect(fetchSpy).toHaveBeenCalledWith(
      "/cdn-cgi/trace",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("asks once and then remembers", async () => {
    const fetchSpy = respondWith(TRACE);

    await detectCountry();
    await detectCountry();
    await detectCountry();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("gives up quietly when the app is not behind Cloudflare", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network"));
    expect(await detectCountry()).toBeNull();
  });

  it("gives up on a response that is not a trace", async () => {
    respondWith("<!doctype html><title>404</title>");
    expect(await detectCountry()).toBeNull();
  });

  it("gives up on an error status", async () => {
    respondWith(TRACE, false);
    expect(await detectCountry()).toBeNull();
  });

  it("does not cache a failure", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network"));
    await detectCountry();
    vi.restoreAllMocks();

    const fetchSpy = respondWith(TRACE);
    expect(await detectCountry()).toBe("FR");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("ignores a cached entry that has gone stale", async () => {
    const stale = { code: "DE", at: Date.now() - 13 * 60 * 60 * 1000 };
    window.localStorage.setItem("app.country", JSON.stringify(stale));

    respondWith(TRACE);
    expect(await detectCountry()).toBe("FR");
  });

  it("ignores a cached entry that has been tampered with", async () => {
    window.localStorage.setItem("app.country", "not json at all");

    respondWith(TRACE);
    expect(await detectCountry()).toBe("FR");
  });
});
