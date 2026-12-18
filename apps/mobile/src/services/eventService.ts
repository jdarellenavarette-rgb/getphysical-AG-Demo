import { z } from "zod";
import { upcomingEventRowSchema, type UpcomingEventRow } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

const NOT_CONFIGURED = { ok: false, reason: "error", message: "Events are unavailable in this build." } as const;
const SIGNED_OUT = { ok: false, reason: "signed_out", message: "Sign in to sign up for events." } as const;

/** What the database says when a sign-up or a cancellation cannot go ahead, in words a person can act on. */
const REFUSALS: [RegExp, string][] = [
  [/EVENT_FULL/, "This event is full."],
  [/EVENT_CLOSED/, "Sign-ups for this event have closed."],
  [/EVENT_NOT_FOUND/, "This event is no longer listed."],
  [/CATEGORY_REQUIRED|INVALID_CATEGORY/, "Choose one of the event's categories."],
  [/ALREADY_ENTERED/, "The organizer has already entered you for this event."],
  [/NOT_REGISTERED/, "Your sign-up can't be cancelled any more. Ask the organizer."],
];

function refusal(error: { message: string; code?: string }): ServiceResult<never> {
  const known = REFUSALS.find(([pattern]) => pattern.test(error.message));
  return known ? { ok: false, reason: "error", message: known[1] } : failure(error);
}

/** Published events that have not ended, soonest first. Readable signed in or out. */
export async function loadUpcomingEvents(): Promise<ServiceResult<UpcomingEventRow[]>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  const { data, error } = await supabase.rpc("upcoming_events");
  if (error) return failure(error);
  const parsed = z.array(upcomingEventRowSchema).safeParse(data ?? []);
  return parsed.success
    ? { ok: true, data: parsed.data }
    : { ok: false, reason: "error", message: "We couldn't read the events. Please retry." };
}

/** Signs the member up, or changes their category when they are already signed up. */
export async function signUpForEvent(eventId: string, category: string | null): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  if (!(await getSessionUserId())) return SIGNED_OUT;
  const { error } = await supabase.rpc("register_for_event", {
    p_event_id: eventId,
    ...(category ? { p_category: category } : {}),
  });
  return error ? refusal(error) : { ok: true, data: null };
}

/** Gives the member's place back. */
export async function cancelEventSignUp(eventId: string): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  if (!(await getSessionUserId())) return SIGNED_OUT;
  const { error } = await supabase.rpc("cancel_event_registration", { p_event_id: eventId });
  return error ? refusal(error) : { ok: true, data: null };
}
