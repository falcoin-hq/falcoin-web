/*
 * One value read once on mount and on demand, in one of three explicit
 * states: isLoading, failed, or loaded.
 */
"use client";

import * as React from "react";

type RecordState<Value> = {
  data: Value | null;
  isLoading: boolean;
  error: unknown;
};

export type RecordResult<Value> = RecordState<Value> & {
  refresh: () => Promise<void>;
};

function failedRecord<Value>(cause: unknown): RecordState<Value> {
  console.error("[app] query failed:", cause);
  return { data: null, isLoading: false, error: cause };
}

export function useRecord<Value>(
  load: () => Promise<Value>,
): RecordResult<Value> {
  const [state, setState] = React.useState<RecordState<Value>>({
    data: null,
    isLoading: true,
    error: null,
  });

  React.useEffect(() => {
    let isActive = true;

    load().then(
      (data) => {
        if (isActive) setState({ data, isLoading: false, error: null });
      },
      (cause: unknown) => {
        if (isActive) setState(failedRecord(cause));
      },
    );

    return () => {
      isActive = false;
    };
  }, [load]);

  const refresh = React.useCallback(async () => {
    setState((current) => ({ ...current, isLoading: true }));
    try {
      setState({ data: await load(), isLoading: false, error: null });
    } catch (cause) {
      setState(failedRecord(cause));
    }
  }, [load]);

  return { ...state, refresh };
}
