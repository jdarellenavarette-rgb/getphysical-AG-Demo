import { z } from "zod";

/**
 * Booking a class or a court from the member app. The database decides
 * capacity, the waitlist, clashes and the price; these schemas describe what
 * it returns (docs/COORDINATION.md).
 */

/** One row of `facility_classes(p_facility_id, p_from, p_to)`. */
export const facilityClassRowSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  instructor: z.string().nullable(),
  starts_at: z.string(),
  ends_at: z.string(),
  capacity: z.number().int().positive(),
  price_php: z.number().nullable(),
  status: z.enum(["SCHEDULED", "CANCELLED"]),
  booked: z.number().int().nonnegative(),
  waitlist: z.number().int().nonnegative(),
  attended: z.number().int().nonnegative(),
});
export type FacilityClassRow = z.infer<typeof facilityClassRowSchema>;

/** The member's own place in a class (`class_bookings`, read through row-level security). */
export const myClassBookingSchema = z.object({
  id: z.string().uuid(),
  session_id: z.string().uuid(),
  status: z.enum(["BOOKED", "WAITLIST"]),
});
export type MyClassBooking = z.infer<typeof myClassBookingSchema>;

const takenSchema = z.object({ starts_at: z.string(), ends_at: z.string() });

/** `court_availability(p_facility_id, p_day)`: the courts and the times each cannot be booked. */
export const courtAvailabilitySchema = z.union([
  z.object({ open: z.literal(false), courts: z.array(z.unknown()) }),
  z.object({
    open: z.literal(true),
    day: z.string(),
    peak_start_hour: z.number().int().nullable(),
    peak_end_hour: z.number().int().nullable(),
    limits: z.object({
      max_days_ahead: z.number().int(),
      min_minutes: z.number().int(),
      max_minutes: z.number().int(),
      max_upcoming: z.number().int(),
    }),
    courts: z.array(
      z.object({
        id: z.string().uuid(),
        name: z.string(),
        sport: z.string().nullable(),
        parent_id: z.string().uuid().nullable(),
        rate_php: z.number().nullable(),
        peak_rate_php: z.number().nullable(),
        taken: z.array(takenSchema),
      }),
    ),
  }),
]);
export type CourtAvailability = z.infer<typeof courtAvailabilitySchema>;
export type OpenCourtAvailability = Extract<CourtAvailability, { open: true }>;
export type CourtSlotCourt = OpenCourtAvailability["courts"][number];

/** The member's own upcoming court booking (`space_bookings`, read through row-level security). */
export const myCourtBookingSchema = z.object({
  id: z.string().uuid(),
  space_id: z.string().uuid(),
  starts_at: z.string(),
  ends_at: z.string(),
  price_php: z.number().nullable(),
});
export type MyCourtBooking = z.infer<typeof myCourtBookingSchema>;

/**
 * Start times (ISO, Philippine time) that are free on a court for a booking of
 * `minutes`, every half hour between `firstHour` and `lastEndHour`, later than
 * `now`. A start is free when the booking would not overlap any taken period.
 */
export function freeCourtStarts(
  day: string,
  taken: readonly { starts_at: string; ends_at: string }[],
  minutes: number,
  now: Date,
  firstHour = 6,
  lastEndHour = 23,
): string[] {
  const busy = taken.map((t) => [Date.parse(t.starts_at), Date.parse(t.ends_at)] as const);
  const starts: string[] = [];
  for (let m = firstHour * 60; m + minutes <= lastEndHour * 60; m += 30) {
    const hh = String(Math.floor(m / 60)).padStart(2, "0");
    const mm = String(m % 60).padStart(2, "0");
    const iso = `${day}T${hh}:${mm}:00+08:00`;
    const from = Date.parse(iso);
    const to = from + minutes * 60_000;
    if (from <= now.getTime()) continue;
    if (busy.some(([s, e]) => s < to && e > from)) continue;
    starts.push(iso);
  }
  return starts;
}

/** The price the database will charge for a court booking, worked out the same way (`price_space_booking`). */
export function courtPrice(
  court: Pick<CourtSlotCourt, "rate_php" | "peak_rate_php">,
  startIso: string,
  minutes: number,
  peak: { start: number | null; end: number | null },
): number | null {
  if (court.rate_php === null) return null;
  // Each minute in the peak hours at the peak rate, the rest at the normal rate (as the database prices it).
  // `startIso` is in Philippine time, like every booking time on screen.
  let peakMinutes = 0;
  if (court.peak_rate_php !== null && peak.start !== null && peak.end !== null) {
    const startMinute = Number(startIso.slice(11, 13)) * 60 + Number(startIso.slice(14, 16));
    for (let m = 0; m < minutes; m++) {
      const hour = Math.floor(((startMinute + m) % 1440) / 60);
      if (hour >= peak.start && hour < peak.end) peakMinutes += 1;
    }
  }
  const total = (court.peak_rate_php ?? court.rate_php) * peakMinutes + court.rate_php * (minutes - peakMinutes);
  return Math.round((total / 60) * 100) / 100;
}

/** Today and the next days as `YYYY-MM-DD` in Philippine time, where venues are. */
export function manilaDays(now: Date, count: number): string[] {
  const days: string[] = [];
  for (let i = 0; i < count; i++) {
    const shifted = new Date(now.getTime() + 8 * 3_600_000 + i * 86_400_000);
    days.push(shifted.toISOString().slice(0, 10));
  }
  return days;
}

/** A court booking at the club today, as front-desk staff see it in the app. */
export const todayCourtBookingSchema = z.object({
  id: z.string().uuid(),
  starts_at: z.string(),
  ends_at: z.string(),
  booked_for: z.string(),
  price_php: z.number().nullable(),
  facility_spaces: z.object({ name: z.string() }).nullable(),
});
export type TodayCourtBooking = z.infer<typeof todayCourtBookingSchema>;

/** One row of `facility_events(p_facility_id)`, as the organizer sees it in the app. */
export const organizerEventRowSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  starts_at: z.string(),
  ends_at: z.string().nullable(),
  capacity: z.number().int().nullable(),
  status: z.enum(["DRAFT", "PUBLISHED", "CANCELLED"]),
  registered: z.number().int(),
  checked_in: z.number().int(),
});
export type OrganizerEventRow = z.infer<typeof organizerEventRowSchema>;

/** One row of `coach_roster()`, as the coach sees it in the app. */
export const coachRosterRowSchema = z.object({
  client_id: z.string().uuid(),
  name: z.string(),
  username: z.string().nullable(),
  avatar_url: z.string().nullable(),
  status: z.enum(["ACTIVE", "PENDING", "CANCELLED"]),
  last_workout_at: z.string().nullable(),
  workouts_7d: z.number().int().nullable(),
});
export type CoachRosterRow = z.infer<typeof coachRosterRowSchema>;
