import { z } from "zod";
import {
  courtAvailabilitySchema,
  facilityClassRowSchema,
  myClassBookingSchema,
  myCourtBookingSchema,
  type CourtAvailability,
  type FacilityClassRow,
  type MyClassBooking,
  type MyCourtBooking,
} from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

const NOT_CONFIGURED = { ok: false, reason: "error", message: "Booking is unavailable in this build." } as const;
const SIGNED_OUT = { ok: false, reason: "signed_out", message: "Sign in to book." } as const;
const UNREADABLE = {
  ok: false,
  reason: "error",
  message: "We couldn't read this venue's times. Please retry.",
} as const;

/** What the database says when a booking cannot go ahead, in words a person can act on. */
const REFUSALS: [RegExp, string][] = [
  [/CLASS_CLOSED/, "This class has closed for booking."],
  [/CLASS_NOT_FOUND/, "This class is no longer on the timetable."],
  // Whole code only: SPACE_ALREADY_BOOKED is a court clash, below.
  [/\bALREADY_BOOKED\b/, "You're already booked into this class."],
  [/APP_BOOKING_CLOSED/, "This venue isn't taking bookings in the app right now."],
  [/SPACE_ALREADY_BOOKED|SPACE_LAYOUT_CONFLICT/, "Someone just booked that time. Choose another."],
  [/INVALID_BOOKING_TIME|INVALID_BOOKING_LENGTH/, "That time can't be booked. Choose another."],
  [/BOOKING_LIMIT_REACHED/, "You already have 3 upcoming bookings here. Cancel one to book another."],
  [/BOOKING_NOT_CANCELLABLE/, "This booking has started or was already cancelled."],
];

function refusal(error: { message: string; code?: string }): ServiceResult<never> {
  const known = REFUSALS.find(([pattern]) => pattern.test(error.message));
  return known ? { ok: false, reason: "error", message: known[1] } : failure(error);
}

export interface VenueClasses {
  classes: FacilityClassRow[];
  /** The member's own place per class id. Empty when signed out. */
  mine: Record<string, MyClassBooking>;
}

/** The venue's classes over the next week, and the member's own places in them. */
export async function loadVenueClasses(facilityId: string, now = new Date()): Promise<ServiceResult<VenueClasses>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  const { data, error } = await supabase.rpc("facility_classes", {
    p_facility_id: facilityId,
    p_from: now.toISOString(),
    p_to: new Date(now.getTime() + 7 * 86_400_000).toISOString(),
  });
  if (error) return failure(error);
  const parsed = z.array(facilityClassRowSchema).safeParse(data ?? []);
  if (!parsed.success) return UNREADABLE;
  const classes = parsed.data.filter((row) => row.status === "SCHEDULED");

  const mine: Record<string, MyClassBooking> = {};
  const userId = await getSessionUserId();
  if (!userId || classes.length === 0) return { ok: true, data: { classes, mine } };
  const own = await supabase
    .from("class_bookings")
    .select("id, session_id, status")
    .eq("user_id", userId)
    .in(
      "session_id",
      classes.map((row) => row.id),
    )
    .in("status", ["BOOKED", "WAITLIST"]);
  if (own.error) return failure(own.error);
  for (const row of own.data) {
    const booking = myClassBookingSchema.safeParse(row);
    if (booking.success) mine[booking.data.session_id] = booking.data;
  }
  return { ok: true, data: { classes, mine } };
}

/** Takes a place, or a place on the waitlist when the class is full. */
export async function bookClass(sessionId: string): Promise<ServiceResult<"BOOKED" | "WAITLIST">> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  if (!(await getSessionUserId())) return SIGNED_OUT;
  const { data, error } = await supabase.rpc("book_class", { p_session_id: sessionId });
  if (error) return refusal(error);
  return { ok: true, data: data === "WAITLIST" ? "WAITLIST" : "BOOKED" };
}

/** Gives the place back. The first person waiting takes it. */
export async function cancelClass(bookingId: string): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  if (!(await getSessionUserId())) return SIGNED_OUT;
  const { error } = await supabase.rpc("cancel_class_booking", { p_booking_id: bookingId });
  return error ? refusal(error) : { ok: true, data: null };
}

export interface CourtDay {
  availability: CourtAvailability;
  /** The member's own upcoming bookings at this venue, any day. */
  mine: MyCourtBooking[];
}

/** Which court times are free on a day (Philippine date), and the member's own upcoming bookings here. */
export async function loadCourtDay(facilityId: string, day: string): Promise<ServiceResult<CourtDay>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  const userId = await getSessionUserId();
  if (!userId) return SIGNED_OUT;
  const [availability, own] = await Promise.all([
    supabase.rpc("court_availability", { p_facility_id: facilityId, p_day: day }),
    supabase
      .from("space_bookings")
      .select("id, space_id, starts_at, ends_at, price_php")
      .eq("facility_id", facilityId)
      .eq("user_id", userId)
      .eq("status", "CONFIRMED")
      .gt("ends_at", new Date().toISOString())
      .order("starts_at", { ascending: true }),
  ]);
  if (availability.error) return failure(availability.error);
  if (own.error) return failure(own.error);
  const parsed = courtAvailabilitySchema.safeParse(availability.data);
  const mine = z.array(myCourtBookingSchema).safeParse(own.data);
  if (!parsed.success || !mine.success) return UNREADABLE;
  return { ok: true, data: { availability: parsed.data, mine: mine.data } };
}

/** Books a court for the member. The price is set by the database; it is paid at the desk. */
export async function bookCourt(spaceId: string, startsAt: string, minutes: number): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  if (!(await getSessionUserId())) return SIGNED_OUT;
  const { error } = await supabase.rpc("book_court", {
    p_space_id: spaceId,
    p_starts_at: startsAt,
    p_minutes: minutes,
  });
  return error ? refusal(error) : { ok: true, data: null };
}

/** Cancels the member's own court booking, up to the moment it starts. */
export async function cancelCourt(bookingId: string): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  if (!(await getSessionUserId())) return SIGNED_OUT;
  const { error } = await supabase.rpc("cancel_court_booking", { p_booking_id: bookingId });
  return error ? refusal(error) : { ok: true, data: null };
}
