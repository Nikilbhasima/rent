import { useCallback, useEffect, useRef, useState } from "react";

interface AsyncState<T> {
  data?: T;
  error?: string;
  loading: boolean;
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({ loading: true });
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true });
    fn()
      .then((data) => !cancelled && setState({ data, loading: false }))
      .catch((e) => !cancelled && setState({ error: messageOf(e), loading: false }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  // Fetches again but keeps the current data on screen while loading.
  const reload = useCallback(async () => {
    try {
      const data = await fnRef.current();
      setState({ data, loading: false });
    } catch (e) {
      setState((s) => ({ ...s, error: messageOf(e), loading: false }));
    }
  }, []);

  return { ...state, reload };
}