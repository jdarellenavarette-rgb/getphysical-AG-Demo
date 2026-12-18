import type { FacilityRow } from "sodia-core";
import { calculateHaversineKm, formatWalkingEta, type UserCoordinates } from "../services/locationService";
import { isOpenAt } from "./openingHours";

export { isOpenAt };

/** "1.2 km • 15 min walk", or null when the venue has no map position or we don't know where you are. */
export function venueDistanceLabel(venue: FacilityRow, from: UserCoordinates): string | null {
  // With location off there is no honest distance: the address is shown instead.
  if (venue.lat == null || venue.lng == null || from.isSimulated) return null;
  const km = calculateHaversineKm(from.latitude, from.longitude, venue.lat, venue.lng);
  return `${km} km • ${formatWalkingEta(km)}`;
}

/** The venue's headline price, or "See plans" when it has not set one. */
export function venuePriceLabel(venue: FacilityRow): string {
  if (venue.court_hourly_price_php != null && venue.registry !== "A") {
    return `₱${venue.court_hourly_price_php.toLocaleString()}/hr Court`;
  }
  if (venue.day_pass_price_php != null) return `₱${venue.day_pass_price_php.toLocaleString()} Day Pass`;
  return "See plans";
}

/** "12/80" checked in during the last two hours, or null when the venue has not set a capacity. */
export function venueOccupancyLabel(venue: FacilityRow): string | null {
  if (!venue.max_capacity) return null;
  return `${venue.inside_now_count ?? 0}/${venue.max_capacity}`;
}

/** Open now: the listed hours when they can be read, otherwise the venue's own switch. */
export function venueOpenNow(venue: FacilityRow, at: Date = new Date()): boolean {
  if (!venue.is_open) return false;
  return isOpenAt(venue.hours, at) ?? true;
}
