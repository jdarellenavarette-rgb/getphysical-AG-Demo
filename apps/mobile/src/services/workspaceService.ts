import { z } from "zod";
import {
  coachRosterRowSchema,
  manilaDays,
  organizerEventRowSchema,
  todayCourtBookingSchema,
  type CoachRosterRow,
  type OrganizerEventRow,
  type TodayCourtBooking,
  type Workplace,
} from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

const SIGNED_OUT = { ok: false, reason: "signed_out", message: "Sign in to see your businesses." } as const;
const UNREADABLE = { ok: false, reason: "error", message: "We couldn't read this. Please retry." } as const;

const workplaceRowSchema = z.object({
  role: z.enum(["OWNER", "ADMIN", "STAFF", "COACH"]),
  facilities: z
    .object({
      id: z.string(),
      name: z.string(),
      business_kind: z.enum(["GYM", "STUDIO", "CLUB", "COACH", "ORGANIZER"]),
      closed_at: z.string().nullable(),
    })
    .nullable(),
});

/** The businesses the signed-in person works at: open ones, not sample workspaces, by name. */
export async function loadWorkplaces(): Promise<ServiceResult<Workplace[]>> {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  if (!supabase || !userId) return SIGNED_OUT;
  const { data, error } = await supabase
    .from("facility_staff")
    .select("role, facilities(id, name, business_kind, closed_at)")
    .eq("user_id", userId);
  if (error) return failure(error);
  const rows = z.array(workplaceRowSchema).safeParse(data ?? []);
  if (!rows.success) return UNREADABLE;
  const workplaces = rows.data
    .flatMap((row) =>
      row.facilities && !row.facilities.closed_at && !row.facilities.id.startsWith("demo_")
        ? [
            {
              facilityId: row.facilities.id,
              name: row.facilities.name,
              kind: row.facilities.business_kind,
              role: row.role,
            },
          ]
        : [],
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  return { ok: true, data: workplaces };
}

/** Today's confirmed court bookings at a club, in start order (Philippine day). */
export async function loadTodayCourtBookings(
  facilityId: string,
  now = new Date(),
): Promise<ServiceResult<TodayCourtBooking[]>> {
  const supabase = getSupabase();
  if (!supabase) return SIGNED_OUT;
  const [today, tomorrow] = manilaDays(now, 2);
  const { data, error } = await supabase
    .from("space_bookings")
    .select("id, starts_at, ends_at, booked_for, price_php, facility_spaces(name)")
    .eq("facility_id", facilityId)
    .eq("status", "CONFIRMED")
    .gte("starts_at", `${today}T00:00:00+08:00`)
    .lt("starts_at", `${tomorrow}T00:00:00+08:00`)
    .order("starts_at", { ascending: true });
  if (error) return failure(error);
  const rows = z.array(todayCourtBookingSchema).safeParse(data ?? []);
  return rows.success ? { ok: true, data: rows.data } : UNREADABLE;
}

/** The organizer's events that have not ended, soonest first. */
export async function loadOrganizerEvents(
  facilityId: string,
  now = new Date(),
): Promise<ServiceResult<OrganizerEventRow[]>> {
  const supabase = getSupabase();
  if (!supabase) return SIGNED_OUT;
  const { data, error } = await supabase.rpc("facility_events", { p_facility_id: facilityId });
  if (error) return failure(error);
  const rows = z.array(organizerEventRowSchema.passthrough()).safeParse(data ?? []);
  if (!rows.success) return UNREADABLE;
  const upcoming = rows.data
    .filter((event) => event.status !== "CANCELLED" && Date.parse(event.ends_at ?? event.starts_at) >= now.getTime())
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  return { ok: true, data: upcoming };
}

/** The coach's clients with when each last trained; invitations waiting for an answer included. */
export async function loadCoachRoster(): Promise<ServiceResult<CoachRosterRow[]>> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return SIGNED_OUT;
  const { data, error } = await supabase.rpc("coach_roster");
  if (error) return failure(error);
  const rows = z.array(coachRosterRowSchema.passthrough()).safeParse(data ?? []);
  return rows.success ? { ok: true, data: rows.data.filter((row) => row.status !== "CANCELLED") } : UNREADABLE;
}
