import { useCallback, useEffect, useState } from "react";
import { bookClass, cancelClass, loadVenueClasses, type VenueClasses } from "../services/bookingService";

export type VenueClassesState =
  { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: VenueClasses };

/** A venue's classes this week with the member's own places. Reloads after every booking or cancellation. */
export function useVenueClasses(facilityId: string | null, enabled: boolean) {
  const [loaded, setLoaded] = useState<{ facilityId: string; state: VenueClassesState } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || !facilityId) return;
    let cancelled = false;
    void loadVenueClasses(facilityId).then((result) => {
      if (cancelled) return;
      setLoaded({
        facilityId,
        state: result.ok ? { status: "ready", data: result.data } : { status: "error", message: result.message },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, facilityId, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  /** Resolves to null on success, or a message to show on the class. */
  const book = useCallback(
    async (sessionId: string): Promise<string | null> => {
      const result = await bookClass(sessionId);
      reload();
      return result.ok ? null : result.message;
    },
    [reload],
  );
  const cancel = useCallback(
    async (bookingId: string): Promise<string | null> => {
      const result = await cancelClass(bookingId);
      reload();
      return result.ok ? null : result.message;
    },
    [reload],
  );

  // One venue's classes never show under another while the next venue's are loading.
  const state: VenueClassesState = loaded && loaded.facilityId === facilityId ? loaded.state : { status: "loading" };
  return { state, retry: reload, book, cancel };
}
