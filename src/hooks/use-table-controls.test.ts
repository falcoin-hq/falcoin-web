import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useTableControls } from "@/hooks/use-table-controls";

type Row = { name: string; episodes: number | null };

const ROWS: Row[] = [
  { name: "Nebula Drift", episodes: 8 },
  { name: "arctic bloom", episodes: 2 },
  { name: "Silent Harbour", episodes: null },
];

const OPTIONS = {
  searchable: (row: Row) => [row.name],
  sorters: {
    name: (row: Row) => row.name,
    episodes: (row: Row) => row.episodes,
  },
  initialSort: { key: "name" as const, direction: "asc" as const },
};

function setup() {
  return renderHook(() =>
    useTableControls<Row, "name" | "episodes">(ROWS, OPTIONS),
  );
}

describe("useTableControls", () => {
  it("sorts case-insensitively on the initial column", () => {
    const { result } = setup();

    expect(result.current.visibleRows.map((row) => row.name)).toEqual([
      "arctic bloom",
      "Nebula Drift",
      "Silent Harbour",
    ]);
  });

  it("filters on the searchable values, ignoring case", () => {
    const { result } = setup();

    act(() => result.current.setSearch("HARBOUR"));

    expect(result.current.visibleRows.map((row) => row.name)).toEqual([
      "Silent Harbour",
    ]);
  });

  it("toggles the direction when the same column is clicked twice", () => {
    const { result } = setup();

    act(() => result.current.toggleSort("name"));
    expect(result.current.sort).toEqual({ key: "name", direction: "desc" });

    act(() => result.current.toggleSort("name"));
    expect(result.current.sort).toEqual({ key: "name", direction: "asc" });
  });

  it("starts a newly selected column ascending", () => {
    const { result } = setup();

    act(() => result.current.toggleSort("episodes"));

    expect(result.current.sort).toEqual({ key: "episodes", direction: "asc" });
  });

  it("treats a row without a searchable value as not matching", () => {
    const { result } = renderHook(() =>
      useTableControls<Row, "name" | "episodes">(ROWS, {
        ...OPTIONS,
        searchable: (row) => [row.episodes === null ? null : row.name],
      }),
    );

    act(() => result.current.setSearch("silent"));

    expect(result.current.visibleRows).toEqual([]);
  });

  it("keeps two empty values in place, and empty strings last too", () => {
    const rows: Row[] = [
      { name: "", episodes: null },
      { name: "Bravo", episodes: null },
      { name: "", episodes: 1 },
      { name: "Alpha", episodes: 3 },
    ];
    const { result } = renderHook(() =>
      useTableControls<Row, "name" | "episodes">(rows, OPTIONS),
    );

    expect(result.current.visibleRows.map((row) => row.name)).toEqual([
      "Alpha",
      "Bravo",
      "",
      "",
    ]);

    act(() => result.current.toggleSort("episodes"));
    act(() => result.current.toggleSort("episodes"));
    expect(result.current.visibleRows.map((row) => row.episodes)).toEqual([
      3,
      1,
      null,
      null,
    ]);
  });

  it("keeps empty values at the bottom whatever the direction", () => {
    const { result } = setup();

    act(() => result.current.toggleSort("episodes"));
    expect(result.current.visibleRows.at(-1)?.episodes).toBeNull();

    act(() => result.current.toggleSort("episodes"));
    expect(result.current.visibleRows.at(-1)?.episodes).toBeNull();
  });
});
