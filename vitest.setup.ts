/*
 * Node ships a global localStorage that shadows jsdom's and lacks its methods
 * unless given a file, so a Map-backed Storage is installed when getItem is
 * missing. After each test the mocks, the shared fakes and the storage are reset.
 * Every render gets the English messages unless the test wraps its own.
 */
import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

vi.mock("@testing-library/react", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@testing-library/react")>();
  const { IntlWrapper } = await import("@/test/intl");

  return {
    ...actual,
    render: ((ui: React.ReactElement, options?: object) =>
      actual.render(ui, {
        wrapper: IntlWrapper,
        ...options,
      })) as typeof actual.render,
    renderHook: ((callback: () => unknown, options?: object) =>
      actual.renderHook(callback, {
        wrapper: IntlWrapper,
        ...options,
      })) as typeof actual.renderHook,
  };
});

import { resetNavigation } from "@/test/navigation";
import { resetSupabase } from "@/test/supabase";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  resetSupabase();
  resetNavigation();
  globalThis.localStorage?.clear();
});

if (typeof globalThis.localStorage?.getItem !== "function") {
  const entries = new Map<string, string>();

  const storage: Storage = {
    get length() {
      return entries.size;
    },
    key: (index) => [...entries.keys()][index] ?? null,
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => void entries.set(key, String(value)),
    removeItem: (key) => void entries.delete(key),
    clear: () => entries.clear(),
  };

  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });
}
