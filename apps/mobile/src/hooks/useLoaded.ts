import { useCallback, useEffect, useState } from "react";
import type { ServiceResult } from "../services/serviceResult";

export type Loaded<T> =
  | { status: "loading" }
  | { status: "error"; message: string; offline: boolean }
  | { status: "ready"; data: T; refreshing: boolean };

/**
 * Loads `load()` while `enabled`, again whenever `key` changes, and on `refresh()`. A reply for an
 * older key never replaces a newer one; a failed refresh keeps the data already on screen.
 */
export function useLoaded<T>(load: () => Promise<ServiceResult<T>>, key: string | null, enabled: boolean) {
  const [loaded, setLoaded] = useState<{ key: string; state: Loaded<T> } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || key === null) return;
    let cancelled = false;
    setLoaded((prev) =>
      prev && prev.key === key && prev.state.status === "ready"
        ? { key, state: { ...prev.state, refreshing: true } }
        : prev,
    );
    void load().then((result) => {
      if (cancelled) return;
      setLoaded((prev) => {
        if (result.ok) return { key, state: { status: "ready", data: result.data, refreshing: false } };
        if (prev && prev.key === key && prev.state.status === "ready") {
          return { key, state: { ...prev.state, refreshing: false } };
        }
        return { key, state: { status: "error", message: result.message, offline: result.reason === "offline" } };
      });
    });
    return () => {
      cancelled = true;
    };
    // `load` is a fresh function each render; the key decides when to load again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key, attempt]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  const state: Loaded<T> = loaded && loaded.key === key ? loaded.state : { status: "loading" };
  return { state, refresh };
}
