import { useCallback, useEffect, useState } from "react";
import { bookCourt, cancelCourt, loadCourtDay, type CourtDay } from "../services/bookingService";

export type CourtDayState =
  | { status: "loading" }
  | { status: "signed_out" }
  | { status: "error"; message: string }
  | { status: "ready"; data: CourtDay };

/** Free court times on one day, and the member's own upcoming bookings at the venue. */
export function useCourtDay(facilityId: string | null, day: string, enabled: boolean) {
  const key = facilityId ? `${facilityId}:${day}` : null;
  const [loaded, setLoaded] = useState<{ key: string; state: CourtDayState } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || !facilityId || !key) return;
    let cancelled = false;
    void loadCourtDay(facilityId, day).then((result) => {
      if (cancelled) return;
      setLoaded({
        key,
        state: result.ok
          ? { status: "ready", data: result.data }
          : result.reason === "signed_out"
            ? { status: "signed_out" }
            : { status: "error", message: result.message },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, facilityId, day, key, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  /** Both resolve to null on success, or a message to show. Either way the free times are reloaded. */
  const book = useCallback(
    async (spaceId: string, startsAt: string, minutes: number): Promise<string | null> => {
      const result = await bookCourt(spaceId, startsAt, minutes);
      reload();
      return result.ok ? null : result.message;
    },
    [reload],
  );
  const cancel = useCallback(
    async (bookingId: string): Promise<string | null> => {
      const result = await cancelCourt(bookingId);
      reload();
      return result.ok ? null : result.message;
    },
    [reload],
  );

  // A day's times never show under another day while the next day is loading.
  const state: CourtDayState = loaded && loaded.key === key ? loaded.state : { status: "loading" };
  return { state, retry: reload, book, cancel };
}
