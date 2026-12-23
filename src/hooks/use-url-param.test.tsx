import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";

import { useUrlParam } from "@/hooks/use-url-param";

beforeEach(() => {
  window.history.replaceState(null, "", "/accounts/view");
});

describe("useUrlParam", () => {
  it("is empty when the URL does not carry the parameter", () => {
    const { result } = renderHook(() => useUrlParam("id"));
    expect(result.current[0]).toBe("");
  });

  it("reads the parameter from the URL", () => {
    window.history.replaceState(null, "", "/accounts/view?id=abc");

    const { result } = renderHook(() => useUrlParam("id"));
    expect(result.current[0]).toBe("abc");
  });

  it("writes it, and removes it when set to empty", () => {
    const { result } = renderHook(() => useUrlParam("id"));

    act(() => result.current[1]("xyz"));
    expect(window.location.search).toBe("?id=xyz");
    expect(result.current[0]).toBe("xyz");

    act(() => result.current[1](""));
    expect(window.location.search).toBe("");
    expect(result.current[0]).toBe("");
  });

  it("follows the back button", () => {
    const { result } = renderHook(() => useUrlParam("id"));

    act(() => {
      window.history.replaceState(null, "", "/accounts/view?id=back");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(result.current[0]).toBe("back");
  });

  it("stops listening once unmounted", () => {
    const { result, unmount } = renderHook(() => useUrlParam("id"));
    const before = result.current[0];
    unmount();

    window.history.replaceState(null, "", "/accounts/view?id=later");
    window.dispatchEvent(new PopStateEvent("popstate"));

    expect(result.current[0]).toBe(before);
  });

  it("renders empty on the server, where there is no URL", () => {
    window.history.replaceState(null, "", "/accounts/view?id=client");

    function Probe() {
      const [value] = useUrlParam("id");
      return <span>[{value}]</span>;
    }

    expect(renderToString(<Probe />)).toContain("[<!-- -->]");
  });
});
