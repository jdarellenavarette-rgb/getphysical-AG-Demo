import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import {
  workspaceHas,
  type BusinessKind,
  type FacilityRole,
  type RegistryType,
  type WorkspaceSection,
} from "sodia-core";
import { createServerSupabase } from "./supabase/server";

export const ACTIVE_FACILITY_COOKIE = "gp_active_facility";

export interface ActiveFacility {
  id: string;
  name: string;
  kind: BusinessKind;
  registryType: RegistryType;
  plan: "FREE" | "PRO";
  logoUrl: string | null;
  role: FacilityRole;
}

export interface SuiteSession {
  userId: string;
  email: string | null;
  displayName: string;
  /** Account roles from the profile (e.g. "coach", "organizer"). Not client-writable. */
  profileRoles: string[];
  /** Businesses that are open. A closed one is listed separately and cannot be worked in. */
  facilities: ActiveFacility[];
  /** Businesses this person closed, or is on the team of, that are closed. */
  closedFacilities: ActiveFacility[];
  active: ActiveFacility | null;
}

/** Resolve the signed-in operator and the facility they are acting for. RLS scopes every row. */
export const getSuiteSession = cache(async (): Promise<SuiteSession | null> => {
  const supabase = await createServerSupabase();
  // The session cookie gives the user id without a network call. It is only used to filter the
  // queries below: the auth server still validates the token (getUser), and the database verifies
  // it again on every query, so a forged cookie yields nothing. Running all three together saves
  // a round trip on every page.
  const {
    data: { session: cookieSession },
  } = await supabase.auth.getSession();
  const userId = cookieSession?.user.id;
  if (!userId) return null;

  const [{ data: auth }, { data: staffRows, error: staffError }, { data: profile, error: profileError }] =
    await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from("facility_staff")
        .select("role, facilities(id, name, registry_type, business_kind, plan, logo_url, closed_at)")
        .eq("user_id", userId),
      supabase.from("profiles").select("name, username, roles").eq("id", userId).maybeSingle(),
    ]);
  if (!auth.user || auth.user.id !== userId) return null;
  // A failed lookup must not look like "this person has no facility".
  if (staffError ?? profileError) {
    throw new Error("Could not load your facilities.", { cause: staffError ?? profileError });
  }

  const all = (staffRows ?? []).flatMap((row) =>
    row.facilities
      ? [
          {
            closed: row.facilities.closed_at !== null,
            id: row.facilities.id,
            name: row.facilities.name,
            kind: row.facilities.business_kind,
            registryType: row.facilities.registry_type,
            plan: row.facilities.plan,
            logoUrl: row.facilities.logo_url,
            role: row.role,
          },
        ]
      : [],
  );

  const strip = ({ closed: _closed, ...facility }: (typeof all)[number]): ActiveFacility => facility;
  const facilities = all.filter((facility) => !facility.closed).map(strip);
  const closedFacilities = all.filter((facility) => facility.closed).map(strip);

  const preferred = (await cookies()).get(ACTIVE_FACILITY_COOKIE)?.value;
  const active = facilities.find((f) => f.id === preferred) ?? facilities[0] ?? null;

  return {
    userId: auth.user.id,
    email: auth.user.email ?? null,
    displayName: profile?.name || profile?.username || auth.user.email || "Operator",
    profileRoles: profile?.roles ?? [],
    facilities,
    closedFacilities,
    active,
  };
});

export type ActiveSuiteSession = SuiteSession & { active: ActiveFacility };

/** For pages inside the suite: the operator must be signed in and acting for a facility. */
export async function requireSuiteSession(): Promise<ActiveSuiteSession> {
  const session = await getSuiteSession();
  if (!session) redirect("/login");
  if (!session.active) redirect("/welcome");
  return { ...session, active: session.active };
}

/**
 * For a page that belongs to one section of a workspace. A coach has no check-in desk and a gym has
 * no court calendar: outside its workspace the page does not exist, whatever the address bar says.
 */
export async function requireSection(section: WorkspaceSection): Promise<ActiveSuiteSession> {
  const session = await requireSuiteSession();
  if (!workspaceHas(session.active.kind, session.active.role, section)) notFound();
  return session;
}

/** Owners and admins manage the venue; staff and coaches operate it. */
export function canManageFacility(role: FacilityRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}
