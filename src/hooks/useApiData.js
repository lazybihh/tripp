// useApiData.js - loads one thing from the server: { data, loading, error, status, reload, setData }.
import { useCallback, useEffect, useRef, useState } from "react";

export function useApiData(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: "", status: 0 });
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: "", status: 0 }));
    try {
      const data = await fetcher();
      if (alive.current) setState({ data, loading: false, error: "", status: 0 });
    } catch (cause) {
      if (alive.current) setState({ data: null, loading: false, error: cause.message || "Could not load this page.", status: cause.status || 0 });
    }
  }, deps);
  useEffect(() => { run(); }, [run]);
  const setData = useCallback((data) => setState((current) => ({ ...current, data })), []);
  return { ...state, reload: run, setData };
}
