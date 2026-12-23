"use client";

import * as React from "react";

type ListState<Row> = {
  rows: Row[];
  loading: boolean;
  error: unknown;
};

export function useList<Row>(
  load: () => Promise<Row[]>,
): ListState<Row> & { refresh: () => Promise<void> } {
  const [state, setState] = React.useState<ListState<Row>>({
    rows: [],
    loading: true,
    error: null,
  });

  const failed = React.useCallback((cause: unknown): ListState<Row> => {
    console.error("[app] list query failed:", cause);
    return { rows: [], loading: false, error: cause };
  }, []);

  React.useEffect(() => {
    let active = true;

    load().then(
      (rows) => {
        if (active) setState({ rows, loading: false, error: null });
      },
      (cause: unknown) => {
        if (active) setState(failed(cause));
      },
    );

    return () => {
      active = false;
    };
  }, [load, failed]);

  const refresh = React.useCallback(async () => {
    setState((current) => ({ ...current, loading: true }));
    try {
      setState({ rows: await load(), loading: false, error: null });
    } catch (cause) {
      setState(failed(cause));
    }
  }, [load, failed]);

  return { ...state, refresh };
}
