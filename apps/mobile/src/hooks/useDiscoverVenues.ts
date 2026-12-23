import { useCallback, useEffect, useMemo } from "react";
import type { FacilityRow } from "sodia-core";
import { getSupabase } from "../lib/supabase";
import { useEcosystemStore } from "../store/ecosystemStore";
import { useMemberStore } from "../store/memberStore";

export type DiscoverVenuesStatus = "loading" | "error" | "empty" | "ready";

/**
 * The venues Discover shows: the real venues from `facilities` (signed in or
 * not). A build without a backend has none to show.
 */
export function useDiscoverVenues() {
  const live = getSupabase() !== null;
  const facilities = useEcosystemStore((state) => state.facilities);
  const venuesLive = useEcosystemStore((state) => state.venuesLive);
  const venuesSync = useMemberStore((state) => state.venuesSync);
  const venuesError = useMemberStore((state) => state.venuesError);
  const refreshVenues = useMemberStore((state) => state.refreshVenues);

  // Venue details change on the web (names, hours, prices), so reload each time Discover opens.
  useEffect(() => {
    if (live) void refreshVenues();
  }, [live, refreshVenues]);

  const venues = useMemo<FacilityRow[]>(() => {
    return live && venuesLive ? [...facilities] : [];
  }, [live, venuesLive, facilities]);

  const status: DiscoverVenuesStatus = !live
    ? "empty"
    : venues.length > 0
      ? "ready"
      : venuesSync === "error"
        ? "error"
        : venuesSync === "ready"
          ? "empty"
          : "loading";

  const retry = useCallback(() => void refreshVenues(), [refreshVenues]);
  // Pull-to-refresh waits for the venues to arrive before the spinner goes.
  const refresh = useCallback(() => refreshVenues(), [refreshVenues]);

  return { live, venues, status, error: venuesError, retry, refresh };
}
