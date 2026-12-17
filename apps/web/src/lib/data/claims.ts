import "server-only";
import { z } from "zod";
import { contactClaimRowSchema, type ContactClaimRow } from "sodia-core";
import { createServerSupabase } from "../supabase/server";

/**
 * People who say one of this business's records is them, waiting for a yes or no. An empty list
 * when it can't be read: the members page does not depend on it.
 */
export async function loadContactClaims(facilityId: string): Promise<ContactClaimRow[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("facility_contact_claims", { p_facility_id: facilityId });
  if (error) return [];
  const parsed = z.array(contactClaimRowSchema).safeParse(data ?? []);
  return parsed.success ? parsed.data : [];
}
