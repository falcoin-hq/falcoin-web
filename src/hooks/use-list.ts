/*
 * A list read once on mount and on demand, in one of three explicit states:
 * isLoading, failed, or loaded (possibly empty).
 */
"use client";

import * as React from "react";

type ListState<Row> = {
  rows: Row[];
  isLoading: boolean;
  error: unknown;
};

export type ListResult<Row> = ListState<Row> & {
  refresh: () => Promise<void>;
};

function failedList<Row>(cause: unknown): ListState<Row> {
  console.error("[app] list query failed:", cause);
  return { rows: [], isLoading: false, error: cause };
}

export function useList<Row>(load: () => Promise<Row[]>): ListResult<Row> {
  const [state, setState] = React.useState<ListState<Row>>({
    rows: [],
    isLoading: true,
    error: null,
  });

  React.useEffect(() => {
    let isActive = true;

    load().then(
      (rows) => {
        if (isActive) setState({ rows, isLoading: false, error: null });
      },
      (cause: unknown) => {
        if (isActive) setState(failedList(cause));
      },
    );

    return () => {
      isActive = false;
    };
  }, [load]);

  const refresh = React.useCallback(async () => {
    setState((current) => ({ ...current, isLoading: true }));
    try {
      setState({ rows: await load(), isLoading: false, error: null });
    } catch (cause) {
      setState(failedList(cause));
    }
  }, [load]);

  return { ...state, refresh };
}
