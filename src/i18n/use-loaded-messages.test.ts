import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Messages } from "@/i18n/load-messages";
import { useLoadedMessages } from "@/i18n/use-loaded-messages";

const loading = vi.hoisted(() => ({
  resolve: (messages: Messages): void => {
    void messages;
  },
}));

vi.mock("@/i18n/load-messages", () => ({
  loadMessages: () =>
    new Promise<Messages>((resolve) => {
      loading.resolve = resolve;
    }),
}));

const MESSAGES = {} as Messages;

describe("useLoadedMessages", () => {
  it("holds nothing until the messages of the language arrive", async () => {
    const { result } = renderHook(() => useLoadedMessages("fr"));
    expect(result.current).toBeNull();

    loading.resolve(MESSAGES);

    await waitFor(() =>
      expect(result.current).toEqual({ locale: "fr", messages: MESSAGES }),
    );
  });

  it("drops messages that arrive after it is gone", async () => {
    const { result, unmount } = renderHook(() => useLoadedMessages("en"));
    unmount();

    loading.resolve(MESSAGES);
    await Promise.resolve();

    expect(result.current).toBeNull();
  });
});
