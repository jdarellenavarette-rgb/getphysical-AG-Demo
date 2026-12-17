import "server-only";
import type { BusinessKind } from "sodia-core";
import { readSetupPreferences, type SetupPreferences } from "../setup-preferences";
import { createServerSupabase } from "../supabase/server";

export interface SetupStep {
  id: string;
  title: string;
  description: string;
  href: string;
  action: string;
  done: boolean;
  /** Can be set aside: the business works without it, and it can be filled in later. */
  optional?: boolean;
  /** Set aside for later by this person. Only ever true for an optional step that is not done. */
  skipped: boolean;
}

/** A step as each workspace defines it, before this person's choices are applied. */
type StepDefinition = Omit<SetupStep, "skipped">;

export interface SetupProgress {
  steps: SetupStep[];
  doneCount: number;
  skippedCount: number;
  /** Nothing left to show: every step is done or set aside, or the guide was put away. */
  complete: boolean;
}

function summarise(definitions: StepDefinition[], preferences: SetupPreferences): SetupProgress {
  const steps = definitions.map((step) => ({
    ...step,
    skipped: !step.done && Boolean(step.optional) && preferences.skipped.has(step.id),
  }));
  const doneCount = steps.filter((s) => s.done).length;
  const skippedCount = steps.filter((s) => s.skipped).length;
  return {
    steps,
    doneCount,
    skippedCount,
    complete: preferences.hidden || doneCount + skippedCount === steps.length,
  };
}

const HEAD = { count: "exact", head: true } as const;

/** What a new gym or studio still has to do before it is really operating. */
async function gymSetup(facilityId: string): Promise<StepDefinition[]> {
  const supabase = await createServerSupabase();
  const [venue, plans, payout, mode, members, scans] = await Promise.all([
    supabase.from("facilities").select("address, hours").eq("id", facilityId).single(),
    supabase.from("facility_products").select("id", HEAD).eq("facility_id", facilityId).eq("is_active", true),
    supabase
      .from("facility_payout_accounts")
      .select("charges_enabled, is_sandbox")
      .eq("facility_id", facilityId)
      .maybeSingle(),
    supabase.rpc("payments_mode"),
    supabase.from("facility_memberships").select("user_id", HEAD).eq("facility_id", facilityId),
    supabase.from("access_scans").select("id", HEAD).eq("facility_id", facilityId).eq("status", "GRANTED"),
  ]);
  const error = venue.error ?? plans.error ?? payout.error ?? mode.error ?? members.error ?? scans.error;
  if (error) throw new Error("Could not load your setup progress.", { cause: error });

  const payoutsReady = Boolean(payout.data?.charges_enabled) && (!payout.data?.is_sandbox || mode.data === "sandbox");
  return [
    {
      id: "details",
      optional: true,
      title: "Add your address and opening hours",
      description: "So members can find you and know when you're open.",
      href: "/settings",
      action: "Add details",
      done: Boolean(venue.data?.address?.trim()) && Boolean(venue.data?.hours?.trim()),
    },
    {
      id: "plan",
      title: "Create your first plan",
      description: "A day pass, a membership, or anything else you sell.",
      href: "/plans",
      action: "Create a plan",
      done: (plans.count ?? 0) > 0,
    },
    // Offered only while it can be done: paying in the app is not open to every business yet.
    ...(payoutsReady || mode.data === "sandbox"
      ? [
          {
            id: "payouts",
            optional: true,
            title: "Set up payouts",
            description: "Members can only buy once you can be paid.",
            href: "/payouts",
            action: "Set up payouts",
            done: payoutsReady,
          },
        ]
      : []),
    {
      id: "member",
      title: "Add your first member",
      description: "Add someone by username, or show your venue code for them to scan.",
      href: "/members",
      action: "Add a member",
      done: (members.count ?? 0) > 0,
    },
    {
      id: "checkin",
      optional: true,
      title: "Check a member in",
      description: "Scan a membership card at the front desk.",
      href: "/check-in",
      action: "Open check-in",
      done: (scans.count ?? 0) > 0,
    },
  ];
}

/** A club is ready once it has courts, players and a booking on the calendar. */
async function clubSetup(facilityId: string): Promise<StepDefinition[]> {
  const supabase = await createServerSupabase();
  const [venue, courts, players, bookings] = await Promise.all([
    supabase.from("facilities").select("address, hours").eq("id", facilityId).single(),
    supabase.from("facility_spaces").select("id", HEAD).eq("facility_id", facilityId),
    supabase.from("facility_memberships").select("user_id", HEAD).eq("facility_id", facilityId),
    supabase.from("space_bookings").select("id", HEAD).eq("facility_id", facilityId),
  ]);
  const error = venue.error ?? courts.error ?? players.error ?? bookings.error;
  if (error) throw new Error("Could not load your setup progress.", { cause: error });
  return [
    {
      id: "details",
      optional: true,
      title: "Add your address and opening hours",
      description: "So players can find you and know when you're open.",
      href: "/settings",
      action: "Add details",
      done: Boolean(venue.data?.address?.trim()) && Boolean(venue.data?.hours?.trim()),
    },
    {
      id: "courts",
      title: "Add your courts",
      description: "Including any court that divides into smaller ones.",
      href: "/schedule",
      action: "Add courts",
      done: (courts.count ?? 0) > 0,
    },
    {
      id: "player",
      title: "Bring in your first player",
      description: "Add someone by username, or show your join code for them to scan.",
      href: "/members",
      action: "Add a player",
      done: (players.count ?? 0) > 0,
    },
    {
      id: "booking",
      optional: true,
      title: "Take your first booking",
      description: "Book a court for someone at the desk.",
      href: "/schedule",
      action: "Open the calendar",
      done: (bookings.count ?? 0) > 0,
    },
  ];
}

/** A coach is ready once someone has accepted their invitation. */
async function coachSetup(userId: string): Promise<StepDefinition[]> {
  const supabase = await createServerSupabase();
  const links = () => supabase.from("coach_clients").select("client_id", HEAD).eq("coach_id", userId);
  const [invited, accepted] = await Promise.all([links(), links().eq("status", "ACTIVE")]);
  const error = invited.error ?? accepted.error;
  if (error) throw new Error("Could not load your setup progress.", { cause: error });
  return [
    {
      id: "invite",
      title: "Invite your first client",
      description: "By their GetPhysical username, or have them scan your coach code.",
      href: "/clients",
      action: "Invite a client",
      done: (invited.count ?? 0) > 0,
    },
    {
      id: "accepted",
      optional: true,
      title: "Have a client accept",
      description: "Their training shows up here once they agree to be coached by you.",
      href: "/clients",
      action: "See invitations",
      done: (accepted.count ?? 0) > 0,
    },
  ];
}

/** An organizer is ready once an event is published, has sign-ups, and someone has been checked in. */
async function organizerSetup(facilityId: string): Promise<StepDefinition[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("facility_events", { p_facility_id: facilityId });
  if (error) throw new Error("Could not load your setup progress.", { cause: error });
  const events = data ?? [];
  return [
    {
      id: "event",
      title: "Publish your first event",
      description: "A tournament, a race or an open-play day.",
      href: "/events",
      action: "Publish an event",
      done: events.length > 0,
    },
    {
      id: "signup",
      optional: true,
      title: "Get your first sign-up",
      description: "Share the event code; people sign up by scanning it in the GetPhysical app.",
      href: "/events",
      action: "Get the event code",
      done: events.some((event) => event.registered > 0),
    },
    {
      id: "arrival",
      optional: true,
      title: "Check someone in on the day",
      description: "Open the event and mark people as they arrive.",
      href: "/events",
      action: "Open events",
      done: events.some((event) => event.checked_in > 0),
    },
  ];
}

/** What a new business still has to do before it is really operating: different for each kind. */
export async function loadSetupProgress(
  facilityId: string,
  kind: BusinessKind,
  userId: string,
): Promise<SetupProgress> {
  const [steps, preferences] = await Promise.all([
    kind === "CLUB"
      ? clubSetup(facilityId)
      : kind === "COACH"
        ? coachSetup(userId)
        : kind === "ORGANIZER"
          ? organizerSetup(facilityId)
          : gymSetup(facilityId),
    readSetupPreferences(facilityId),
  ]);
  return summarise(steps, preferences);
}
