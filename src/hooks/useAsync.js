// useAsync.js — shared React hooks for loading data, listing a service's records and running actions.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { settingsService } from "../services/adminService";
import { DEFAULT_PLANNER_RULES, mergePlannerRules } from "../services/plannerService.js";

/* loading / error / empty handling for any async loader */
export function useAsync(load, subscribe) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });

  const run = useCallback(async () => {
    try {
      const data = await load();
      setState({ data, loading: false, error: "" });
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error: error.message || "Could not load data." }));
    }
  }, [load]);

  useEffect(() => {
    run();
    return subscribe ? subscribe(run) : undefined;
  }, [run, subscribe]);

  return { ...state, reload: run };
}

/* const { items, loading, error, reload } = useCollection(bookingsService); */
export function useCollection(service) {
  const load = useCallback(() => service.list(), [service]);
  const subscribe = service.subscribe;
  const { data, loading, error, reload } = useAsync(load, subscribe);
  return { items: data || [], loading, error, reload };
}

/* "Run an action and show its error" - used by every admin list page.
   const { error, run } = useAction();  ...  run(() => bookingsService.remove(id)); */
export function useAction() {
  const [error, setError] = useState("");
  const run = useCallback(async (action) => {
    setError("");
    try {
      await action();
      return true;
    } catch (err) {
      setError(err.message || "Something went wrong.");
      return false;
    }
  }, []);
  return { error, run };
}


// Public pages subscribe to their own page service.
export function useContent(service) {
  if (!service) throw new Error("useContent needs the page service for this screen.");
  useSyncExternalStore(service.subscribe, service.getVersion);
  const t = (key) => {
    const value = service.get(key);
    return value === undefined || value === null ? "" : value;
  };
  const list = (key) => service.get(key) || [];
  const on = (key) => service.get(key) !== false;
  return { t, list, on };
}


// Shared planner settings used by destination and trip-planning pages.
export function usePlannerRules() {
  const [rules, setRules] = useState(DEFAULT_PLANNER_RULES);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = () => settingsService.get()
      .then((settings) => {
        if (!active) return;
        setRules(mergePlannerRules(settings.plannerRules));
        setError("");
      })
      .catch((cause) => {
        if (!active) return;
        setRules(mergePlannerRules());
        setError(cause.message || "Could not load trip planner rules.");
      });

    load();
    const unsubscribe = settingsService.subscribe(load);
    return () => { active = false; unsubscribe(); };
  }, []);

  return { rules, error };
}
