import "server-only";
import { WORKSPACES, roleLabel, type BusinessKind, type FacilityRole } from "sodia-core";
import { createServerSupabase } from "../supabase/server";

export interface StaffInvitation {
  id: string;
  businessName: string;
  product: string;
  role: string;
  invitedBy: string;
  invitedAt: string;
}

/** Team invitations waiting for the signed-in person. Empty when they can't be read: nothing else depends on them. */
export async function loadMyInvitations(): Promise<StaffInvitation[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("my_staff_invitations");
  if (error) return [];
  return (data ?? []).map((row) => ({
    id: row.invite_id,
    businessName: row.facility_name,
    product: WORKSPACES[row.business_kind as BusinessKind].product,
    role: roleLabel(row.role as FacilityRole),
    invitedBy: row.invited_by_name,
    invitedAt: row.invited_at,
  }));
}
