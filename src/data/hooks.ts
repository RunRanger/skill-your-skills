import { useEffect, useRef, useState, type DependencyList } from 'react';
import type { Backend } from './backend';
import { useBackend } from './backendContext';

export interface QueryState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * Laedt Daten aus dem Backend und aktualisiert automatisch, sobald sich per
 * Realtime (oder lokal per BroadcastChannel) etwas geaendert hat.
 */
export function useQuery<T>(
  loader: (backend: Backend) => Promise<T>,
  deps: DependencyList = [],
): QueryState<T> {
  const { backend, revision } = useBackend();
  const [state, setState] = useState<QueryState<T>>({ data: null, loading: true, error: null });
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    let cancelled = false;
    setState((prev) => ({ ...prev, loading: true }));
    loaderRef
      .current(backend)
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: null });
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setState({ data: null, loading: false, error: e instanceof Error ? e.message : String(e) });
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backend, revision, ...deps]);

  return state;
}
