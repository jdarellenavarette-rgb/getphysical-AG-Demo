import "server-only";
import type { FacilityRole } from "sodia-core";
import { createServerSupabase } from "../supabase/server";

export interface TeamMember {
  userId: string;
  name: string;
  username: string | null;
  role: FacilityRole;
  addedAt: string | null;
}

/** Everyone who can sign in to the suite for this venue. */
export async function loadTeam(facilityId: string): Promise<TeamMember[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("facility_team", { p_facility_id: facilityId });
  if (error) throw new Error("Could not load the team.", { cause: error });
  return (data ?? []).map((row) => ({
    userId: row.user_id,
    name: row.name,
    username: row.username,
    role: row.role,
    addedAt: row.added_at,
  }));
}

export interface TeamInvite {
  id: string;
  /** Who was invited: their email address, or their name when invited by username. */
  who: string;
  role: FacilityRole;
  invitedAt: string;
}

/** Invitations still waiting to be accepted. Owners and admins only. */
export async function loadTeamInvites(facilityId: string): Promise<TeamInvite[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("facility_staff_invites")
    .select("id, email, invited_user, role, created_at")
    .eq("facility_id", facilityId)
    .is("accepted_at", null)
    .is("cancelled_at", null)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error("Could not load the invitations.", { cause: error });
  const userIds = [...new Set(data.flatMap((row) => (row.invited_user ? [row.invited_user] : [])))];
  const names = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: people } = await supabase.from("profiles").select("id, name, username").in("id", userIds);
    for (const person of people ?? []) names.set(person.id, person.name || `@${person.username ?? "member"}`);
  }
  return data.map((row) => ({
    id: row.id,
    who: row.email ?? (row.invited_user ? (names.get(row.invited_user) ?? "Invited member") : "Invited member"),
    role: row.role,
    invitedAt: row.created_at,
  }));
}
