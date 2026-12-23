"use client";

import * as React from "react";

export type SortDirection = "asc" | "desc";

export type SortState<Key extends string> = {
  key: Key;
  direction: SortDirection;
};

type Options<Row, Key extends string> = {
  searchable: (row: Row) => (string | null | undefined)[];
  sorters: Record<Key, (row: Row) => string | number | null | undefined>;
  initialSort: SortState<Key>;
};

export function useTableControls<Row, Key extends string>(
  rows: Row[],
  { searchable, sorters, initialSort }: Options<Row, Key>,
) {
  const [search, setSearch] = React.useState("");
  const [sort, setSort] = React.useState<SortState<Key>>(initialSort);

  const toggleSort = React.useCallback((key: Key) => {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "asc" },
    );
  }, []);

  const visibleRows = React.useMemo(() => {
    const needle = search.trim().toLowerCase();

    const filtered = needle
      ? rows.filter((row) =>
          searchable(row).some((value) =>
            (value ?? "").toLowerCase().includes(needle),
          ),
        )
      : rows;

    const accessor = sorters[sort.key];
    const factor = sort.direction === "asc" ? 1 : -1;

    return [...filtered].sort((a, b) => {
      const left = accessor(a);
      const right = accessor(b);

      if (left == null || left === "")
        return right == null || right === "" ? 0 : 1;
      if (right == null || right === "") return -1;

      if (typeof left === "number" && typeof right === "number") {
        return (left - right) * factor;
      }

      return (
        String(left).localeCompare(String(right), undefined, {
          sensitivity: "base",
          numeric: true,
        }) * factor
      );
    });
  }, [rows, search, sort, searchable, sorters]);

  return { search, setSearch, sort, toggleSort, visibleRows };
}
