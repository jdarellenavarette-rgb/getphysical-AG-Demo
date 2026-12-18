import type { FacilityRow } from "sodia-core";
import { calculateHaversineKm, formatWalkingEta, type UserCoordinates } from "../services/locationService";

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

const MANILA_CLOCK = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Manila",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** "6", "6:30", "6AM", "10:00 PM", "22:00" → minutes after midnight; null when it isn't a time. */
function minutesOf(text: string): number | null {
  const m = text
    .trim()
    .toLowerCase()
    .match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?$/);
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = m[2] ? Number(m[2]) : 0;
  const half = m[3]?.replace(/\./g, "");
  if (hour > 24 || minute > 59) return null;
  if (half === "pm" && hour < 12) hour += 12;
  if (half === "am" && hour === 12) hour = 0;
  return hour * 60 + minute;
}

/**
 * Whether the venue is open at that moment (Philippine time), read from its listed hours when they
 * are one daily range ("6 AM – 10 PM", "06:00-22:00", "24/7"). Null when the hours can't be read;
 * the venue's own open/closed switch then decides.
 */
export function isOpenAt(hours: string | null, at: Date = new Date()): boolean | null {
  if (!hours) return null;
  const text = hours
    .toLowerCase()
    .replace(/^open\s+/, "")
    .trim();
  if (/^(24\/7|24 hours|24hrs|24 hrs|open 24 hours)$/.test(text)) return true;
  const parts = text.split(/\s*(?:-|–|—|to)\s*/);
  if (parts.length !== 2) return null;
  const open = minutesOf(parts[0]!);
  const close = minutesOf(parts[1]!);
  if (open == null || close == null) return null;
  const [h, m] = MANILA_CLOCK.format(at).split(":").map(Number);
  const now = (h ?? 0) * 60 + (m ?? 0);
  // Past midnight ("6 PM – 2 AM") wraps around.
  return close > open ? now >= open && now < close : now >= open || now < close;
}

/** Open now: the listed hours when they can be read, otherwise the venue's own switch. */
export function venueOpenNow(venue: FacilityRow, at: Date = new Date()): boolean {
  if (!venue.is_open) return false;
  return isOpenAt(venue.hours, at) ?? true;
}
