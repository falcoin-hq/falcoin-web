import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useRecord } from "@/hooks/use-record";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useRecord", () => {
  it("starts loading, then holds the value", async () => {
    const { result } = renderHook(() => useRecord(async () => ({ id: 1 })));

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual({ id: 1 }));
    expect(result.current.error).toBeNull();
  });

  it("keeps a refused query for the screen to explain, with no value", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { result } = renderHook(() =>
      useRecord(async () => {
        throw new Error("not found");
      }),
    );

    await waitFor(() =>
      expect(result.current.error).toEqual(new Error("not found")),
    );
    expect(result.current.data).toBeNull();
  });

  it("reloads on demand, and reports a failure on the way", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const load = vi
      .fn<() => Promise<number>>()
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(2)
      .mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useRecord(load));
    await waitFor(() => expect(result.current.data).toBe(1));

    await act(() => result.current.refresh());
    expect(result.current.data).toBe(2);

    await act(() => result.current.refresh());
    expect(result.current.error).toEqual(new Error("offline"));
    expect(result.current.data).toBeNull();
  });

  it("drops an answer that arrives after unmounting", async () => {
    let resolve: (value: number) => void = () => {};
    let reject: (cause: unknown) => void = () => {};
    const pending = vi
      .fn<() => Promise<number>>()
      .mockImplementationOnce(() => new Promise((ok) => (resolve = ok)))
      .mockImplementationOnce(() => new Promise((_, ko) => (reject = ko)));

    const first = renderHook(() => useRecord(pending));
    first.unmount();
    resolve(1);

    const second = renderHook(() => useRecord(pending));
    second.unmount();
    reject(new Error("late"));

    await Promise.resolve();
    expect(first.result.current.data).toBeNull();
    expect(second.result.current.error).toBeNull();
  });
});
