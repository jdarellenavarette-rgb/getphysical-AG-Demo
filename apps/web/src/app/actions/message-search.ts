"use server";

import { z } from "zod";
import { businessContactSchema, type BusinessContact } from "sodia-core";
import { requireSuiteSession } from "../../lib/active-facility";
import { describeDbError } from "../../lib/form-state";
import { createServerSupabase } from "../../lib/supabase/server";

export type ContactResult<T> = { ok: true; data: T } | { ok: false; message: string };

const KNOWN = {
  RATE_LIMITED: "That's a lot of searching. Wait a minute and try again.",
  NO_TIE: "You can message your members, clients, and people who booked or signed up with you.",
  FORBIDDEN: "Only the business's team can do this.",
};

/**
 * People the active business may message, best matches first. With nothing typed: the most
 * recent ones, as suggestions.
 */
export async function searchBusinessContacts(query: string): Promise<ContactResult<BusinessContact[]>> {
  const q = z.string().max(60).safeParse(query);
  if (!q.success) return { ok: false, message: "Keep the search under 60 characters." };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("business_contact_search", {
    p_facility_id: active.id,
    p_query: q.data.trim(),
  });
  if (error) return { ok: false, message: describeDbError(error, KNOWN, "We couldn't search. Please retry.") };
  const rows = z.array(businessContactSchema).safeParse(data ?? []);
  return rows.success ? { ok: true, data: rows.data } : { ok: false, message: "We couldn't read the results." };
}

/** Opens (or finds) the active business's thread with this person, ready to write in. */
export async function openBusinessConversation(userId: string): Promise<ContactResult<string>> {
  const id = z.string().uuid().safeParse(userId);
  if (!id.success) return { ok: false, message: "That person can't be found." };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("open_business_conversation", {
    p_facility_id: active.id,
    p_user_id: id.data,
  });
  if (error || !data) {
    return { ok: false, message: describeDbError(error ?? { message: "" }, KNOWN, "We couldn't open the chat.") };
  }
  return { ok: true, data };
}
