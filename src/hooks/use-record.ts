"use client";

import * as React from "react";

type RecordState<Value> = {
  data: Value | null;
  loading: boolean;
  error: unknown;
};

export function useRecord<Value>(
  load: () => Promise<Value>,
): RecordState<Value> & { refresh: () => Promise<void> } {
  const [state, setState] = React.useState<RecordState<Value>>({
    data: null,
    loading: true,
    error: null,
  });

  const failed = React.useCallback((cause: unknown): RecordState<Value> => {
    console.error("[app] query failed:", cause);
    return { data: null, loading: false, error: cause };
  }, []);

  React.useEffect(() => {
    let active = true;

    load().then(
      (data) => {
        if (active) setState({ data, loading: false, error: null });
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
      setState({ data: await load(), loading: false, error: null });
    } catch (cause) {
      setState(failed(cause));
    }
  }, [load, failed]);

  return { ...state, refresh };
}
