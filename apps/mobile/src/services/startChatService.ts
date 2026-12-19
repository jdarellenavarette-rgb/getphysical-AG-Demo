import { z } from "zod";
import { chatSuggestionSchema, type ChatSuggestion } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

/** People the member follows (or who follow them) and the businesses they belong to, to start a chat with. */
export async function loadChatSuggestions(): Promise<ServiceResult<ChatSuggestion[]>> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) {
    return { ok: false, reason: "signed_out", message: "Sign in to send messages." };
  }
  const { data, error } = await supabase.rpc("chat_suggestions");
  if (error) return failure(error);
  const rows = z.array(chatSuggestionSchema).safeParse(data ?? []);
  return rows.success ? { ok: true, data: rows.data } : { ok: false, reason: "error", message: "Please retry." };
}

/** The member's chat with one of their businesses, opened in the account. */
export async function openBusinessChat(facilityId: string): Promise<ServiceResult<string>> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) {
    return { ok: false, reason: "signed_out", message: "Sign in to send messages." };
  }
  const { data, error } = await supabase.rpc("ensure_facility_conversation", { p_facility_id: facilityId });
  if (!error && data) return { ok: true, data };
  if (error && /NOT_A_MEMBER/.test(error.message)) {
    return { ok: false, reason: "forbidden", message: "You can message a business once you're a member." };
  }
  return error ? failure(error) : { ok: false, reason: "error", message: "Please retry." };
}
