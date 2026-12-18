import "server-only";
import { bracketSchema, type Bracket } from "sodia-core";
import { createServerSupabase } from "../supabase/server";

export interface VenueEvent {
  id: string;
  title: string;
  description: string | null;
  sport: string | null;
  startsAt: string;
  endsAt: string | null;
  capacity: number | null;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED";
  registered: number;
  checkedIn: number;
  /** What it costs to enter; null when it is free. */
  entryFee: number | null;
  categories: string[];
  /** Already finished (or started, when no end time is set). */
  isPast: boolean;
}

export interface EventAttendee {
  /** Unique in the list: "u:<account>" for an app sign-up, "w:<entry>" for a walk-in. */
  key: string;
  /** The account, for an app sign-up; null for a walk-in. */
  userId: string | null;
  /** The entry, for someone added without the app; null for an app sign-up. */
  walkInId: string | null;
  name: string;
  username: string | null;
  status: "REGISTERED" | "CANCELLED";
  category: string | null;
  registeredAt: string | null;
  checkedInAt: string | null;
}

/** Every event the venue runs, soonest upcoming first, then the most recent past ones. */
export async function loadEvents(facilityId: string): Promise<VenueEvent[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("facility_events", { p_facility_id: facilityId });
  if (error) throw new Error("Could not load events.", { cause: error });
  const now = Date.now();
  const events = (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    sport: row.sport,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    capacity: row.capacity,
    status: row.status,
    registered: row.registered,
    checkedIn: row.checked_in,
    entryFee: row.entry_fee_php === null ? null : Number(row.entry_fee_php),
    categories: row.categories ?? [],
    isPast: new Date(row.ends_at ?? row.starts_at).getTime() < now,
  }));
  const upcoming = events.filter((e) => !e.isPast).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return [...upcoming, ...events.filter((e) => e.isPast)];
}

/** Everyone signed up: app sign-ups and people the business added without the app. */
export async function loadEventRoster(eventId: string): Promise<EventAttendee[]> {
  const supabase = await createServerSupabase();
  const [roster, walkIns] = await Promise.all([
    supabase.rpc("event_roster", { p_event_id: eventId }),
    supabase
      .from("event_walk_ins")
      .select("id, name, category, status, registered_at, checked_in_at")
      .eq("event_id", eventId)
      .order("registered_at")
      .limit(2000),
  ]);
  if (roster.error) throw new Error("Could not load the sign-up list.", { cause: roster.error });
  if (walkIns.error) throw new Error("Could not load the sign-up list.", { cause: walkIns.error });
  const fromApp = (roster.data ?? []).map((row): EventAttendee => ({
    key: `u:${row.user_id}`,
    userId: row.user_id,
    walkInId: null,
    name: row.name,
    username: row.username,
    status: row.status === "CANCELLED" ? "CANCELLED" : "REGISTERED",
    category: row.category,
    registeredAt: row.registered_at,
    checkedInAt: row.checked_in_at,
  }));
  const added = (walkIns.data ?? []).map((row): EventAttendee => ({
    key: `w:${row.id}`,
    userId: null,
    walkInId: row.id,
    name: row.name,
    username: null,
    status: row.status === "CANCELLED" ? "CANCELLED" : "REGISTERED",
    category: row.category,
    registeredAt: row.registered_at,
    checkedInAt: row.checked_in_at,
  }));
  return [...fromApp, ...added].sort((a, b) => (a.registeredAt ?? "").localeCompare(b.registeredAt ?? ""));
}

/** The event's draw, when one has been made. Anything that does not match the contract is ignored. */
export async function loadEventBracket(facilityId: string, eventId: string): Promise<Bracket | null> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("events")
    .select("bracket")
    .eq("id", eventId)
    .eq("facility_id", facilityId)
    .maybeSingle();
  if (error) throw new Error("Could not load the bracket.", { cause: error });
  const parsed = bracketSchema.safeParse(data?.bracket);
  return parsed.success ? parsed.data : null;
}
