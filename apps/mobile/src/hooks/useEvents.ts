import { useCallback, useEffect, useRef, useState } from "react";
import type { UpcomingEventRow } from "sodia-core";
import { cancelEventSignUp, loadUpcomingEvents, signUpForEvent } from "../services/eventService";

export type EventsState =
  | { status: "loading" }
  | { status: "error"; message: string; offline: boolean }
  | { status: "ready"; events: readonly UpcomingEventRow[]; refreshing: boolean; stale: boolean };

/**
 * The events a person can sign up for, loaded while `enabled` (the screen is
 * open). Signing up and cancelling show at once and are then confirmed by
 * reloading the list, so the places left are the organizer's real numbers.
 */
export function useEvents(enabled: boolean) {
  const [state, setState] = useState<EventsState>({ status: "loading" });
  // Bumped on every load, so a slow reply can't overwrite a newer one.
  const request = useRef(0);

  const load = useCallback(async (quiet: boolean) => {
    const mine = ++request.current;
    setState((prev) =>
      prev.status === "ready" ? { ...prev, refreshing: !quiet } : quiet ? prev : { status: "loading" },
    );
    const result = await loadUpcomingEvents();
    if (mine !== request.current) return;
    setState((prev) => {
      if (result.ok) return { status: "ready", events: result.data, refreshing: false, stale: false };
      // A failed refresh keeps the list that is on screen and says it may be out of date.
      if (prev.status === "ready") return { ...prev, refreshing: false, stale: true };
      return { status: "error", message: result.message, offline: result.reason === "offline" };
    });
  }, []);

  useEffect(() => {
    if (enabled) void load(false);
  }, [enabled, load]);

  const patch = useCallback((eventId: string, change: (event: UpcomingEventRow) => UpcomingEventRow) => {
    setState((prev) =>
      prev.status === "ready"
        ? { ...prev, events: prev.events.map((event) => (event.id === eventId ? change(event) : event)) }
        : prev,
    );
  }, []);

  /** Resolves to null on success, or a message to show on the event. */
  const signUp = useCallback(
    async (eventId: string, category: string | null): Promise<string | null> => {
      const result = await signUpForEvent(eventId, category);
      if (!result.ok) {
        // "Full" or "closed" means the list on screen is out of date.
        void load(true);
        return result.message;
      }
      patch(eventId, (event) => ({
        ...event,
        my_status: "REGISTERED",
        my_category: category,
        places_left:
          event.places_left === null || event.my_status === "REGISTERED"
            ? event.places_left
            : Math.max(event.places_left - 1, 0),
      }));
      void load(true);
      return null;
    },
    [load, patch],
  );

  const cancel = useCallback(
    async (eventId: string): Promise<string | null> => {
      const result = await cancelEventSignUp(eventId);
      if (!result.ok) return result.message;
      patch(eventId, (event) => ({
        ...event,
        my_status: "CANCELLED",
        places_left: event.places_left === null ? null : event.places_left + 1,
      }));
      void load(true);
      return null;
    },
    [load, patch],
  );

  return { state, refresh: () => void load(false), signUp, cancel };
}
