import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useNewVersion } from "@/hooks/use-new-version";

function mockVersionResponses(...buildIds: (string | null)[]) {
  const fetchMock = vi.fn();
  for (const buildId of buildIds) {
    fetchMock.mockImplementationOnce(() =>
      buildId === null
        ? Promise.reject(new Error("network error"))
        : Promise.resolve(new Response(JSON.stringify({ buildId }))),
    );
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    value: state,
    configurable: true,
  });
}

async function tick() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  setVisibility("visible");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useNewVersion", () => {
  it("polls every ten minutes by default", async () => {
    const fetchMock = mockVersionResponses("abc", "abc");
    renderHook(() => useNewVersion());
    await tick();

    await advance(10 * 60_000 - 1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await advance(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("asks for the file without letting a cache answer", async () => {
    const fetchMock = mockVersionResponses("abc");
    renderHook(() => useNewVersion(1000));
    await tick();

    expect(fetchMock).toHaveBeenCalledWith("/version.json", {
      cache: "no-store",
    });
  });

  it("ignores an error status or a body without a build id", async () => {
    const fetchMock = vi.fn();
    fetchMock
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ buildId: 7 })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ buildId: "abc" })));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useNewVersion(1000));
    await tick();
    await advance(1000);
    await advance(1000);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result.current).toBe(false);
  });

  it("polls nothing under the development server", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const fetchMock = mockVersionResponses("abc");

    try {
      renderHook(() => useNewVersion(1000));
      await tick();
      await advance(5000);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("ignores the tab being hidden again", async () => {
    const fetchMock = mockVersionResponses("abc", "def");
    renderHook(() => useNewVersion(60_000));
    await tick();

    setVisibility("hidden");
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("stays false while the build id does not change", async () => {
    mockVersionResponses("abc", "abc", "abc");
    const { result } = renderHook(() => useNewVersion(1000));
    await tick();

    await advance(1000);
    await advance(1000);

    expect(result.current).toBe(false);
  });

  it("flips true once a poll reports a different build id", async () => {
    mockVersionResponses("abc", "abc", "def");
    const { result } = renderHook(() => useNewVersion(1000));
    await tick();

    await advance(1000);
    await advance(1000);

    expect(result.current).toBe(true);
  });

  it("ignores a failed fetch instead of treating it as a new version", async () => {
    mockVersionResponses("abc", null, "abc");
    const { result } = renderHook(() => useNewVersion(1000));
    await tick();

    await advance(1000);
    await advance(1000);

    expect(result.current).toBe(false);
  });

  it("does not poll while the tab is hidden", async () => {
    const fetchMock = mockVersionResponses("abc", "def");
    setVisibility("hidden");
    renderHook(() => useNewVersion(1000));
    await tick();

    await advance(5000);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("checks again as soon as the tab becomes visible", async () => {
    mockVersionResponses("abc", "def");
    setVisibility("hidden");
    const { result } = renderHook(() => useNewVersion(60_000));
    await tick();

    setVisibility("visible");
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(result.current).toBe(true);
  });
});
