import { z } from "zod";
import { personResultSchema, peopleSearchReady, type PersonResult } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

/** People whose name or username matches (`search_people()`): signed-in members only. */
export async function searchPeople(query: string): Promise<ServiceResult<PersonResult[]>> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) {
    return { ok: false, reason: "signed_out", message: "Sign in to find people." };
  }
  if (!peopleSearchReady(query)) return { ok: true, data: [] };
  const { data, error } = await supabase.rpc("search_people", { p_query: query.trim() });
  if (error) {
    return /RATE_LIMITED/.test(error.message)
      ? { ok: false, reason: "error", message: "You've searched a lot just now. Try again in a while." }
      : failure(error);
  }
  const parsed = z.array(personResultSchema).safeParse(data ?? []);
  return parsed.success
    ? { ok: true, data: parsed.data }
    : { ok: false, reason: "error", message: "We couldn't read the results. Please retry." };
}
