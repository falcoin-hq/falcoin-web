import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useList } from "@/hooks/use-list";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useList", () => {
  it("starts loading, then holds the rows", async () => {
    const load = vi.fn(async () => ["a", "b"]);
    const { result } = renderHook(() => useList(load));

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.rows).toEqual(["a", "b"]);
    expect(result.current.error).toBeNull();
  });

  it("keeps a refused query for the screen to explain, with an empty list", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const load = vi.fn(async () => {
      throw { code: "42501" };
    });
    const { result } = renderHook(() => useList<string>(load));

    await waitFor(() =>
      expect(result.current.error).toEqual({ code: "42501" }),
    );
    expect(result.current.rows).toEqual([]);
  });

  it("reloads on demand, and reports a failure on the way", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const load = vi
      .fn<() => Promise<string[]>>()
      .mockResolvedValueOnce(["first"])
      .mockResolvedValueOnce(["second"])
      .mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useList(load));
    await waitFor(() => expect(result.current.rows).toEqual(["first"]));

    await act(() => result.current.refresh());
    expect(result.current.rows).toEqual(["second"]);

    await act(() => result.current.refresh());
    expect(result.current.error).toEqual(new Error("offline"));
    expect(result.current.isLoading).toBe(false);
  });

  it("drops an answer that arrives after unmounting", async () => {
    let resolve: (rows: string[]) => void = () => {};
    let reject: (cause: unknown) => void = () => {};
    const pending = vi
      .fn<() => Promise<string[]>>()
      .mockImplementationOnce(() => new Promise((ok) => (resolve = ok)))
      .mockImplementationOnce(() => new Promise((_, ko) => (reject = ko)));

    const first = renderHook(() => useList(pending));
    first.unmount();
    resolve(["late"]);

    const second = renderHook(() => useList(pending));
    second.unmount();
    reject(new Error("late"));

    await Promise.resolve();
    expect(first.result.current.rows).toEqual([]);
    expect(second.result.current.error).toBeNull();
  });
});
