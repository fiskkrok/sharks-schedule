import { useCallback, useEffect, useState } from 'react';

/**
 * Run `load(a, b)` and keep its latest result. `load` must be a stable
 * function. A reload keeps showing the old data until the new data arrives.
 */
export function useAsync(load, a, b) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ data: null, error: null });

  useEffect(() => {
    let stale = false;
    load(a, b).then(
      (data) => stale || setState({ data, error: null }),
      (error) => stale || setState((prev) => ({ ...prev, error }))
    );
    return () => {
      stale = true;
    };
  }, [load, a, b, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, reload };
}
