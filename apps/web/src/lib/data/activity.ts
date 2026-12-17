import "server-only";
import { z } from "zod";
import type { ActivityEntry } from "../activity";
import { createServerSupabase } from "../supabase/server";

export const ACTIVITY_PAGE_SIZE = 50;

const detailsSchema = z.record(z.string(), z.unknown());

/** The newest team actions for this business. Pass the last id seen to read further back. Owners and admins only. */
export async function loadActivity(facilityId: string, before?: number): Promise<ActivityEntry[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("facility_activity", {
    p_facility_id: facilityId,
    p_before: before,
    p_limit: ACTIVITY_PAGE_SIZE,
  });
  if (error) throw new Error("Could not load the activity log.", { cause: error });
  return (data ?? []).map((row) => {
    const details = detailsSchema.safeParse(row.details);
    return {
      id: row.id,
      at: row.created_at,
      actor: row.actor_name,
      subject: row.subject,
      action: row.action === "INSERT" || row.action === "DELETE" ? row.action : "UPDATE",
      label: row.label || null,
      details: details.success ? details.data : {},
    };
  });
}
