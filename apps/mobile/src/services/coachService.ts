import { z } from "zod";
import { myCoachRowSchema, type MyCoachRow } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

const SIGNED_OUT = { ok: false, reason: "signed_out", message: "Sign in to see this." } as const;
const GONE = { ok: false, reason: "error", message: "This invitation is no longer open." } as const;

/** The member's coaches and the invitations waiting for an answer (`my_coaches()`). */
export async function loadMyCoaches(): Promise<ServiceResult<MyCoachRow[]>> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return SIGNED_OUT;
  const { data, error } = await supabase.rpc("my_coaches");
  if (error) return failure(error);
  const parsed = z.array(myCoachRowSchema).safeParse(data ?? []);
  return parsed.success
    ? { ok: true, data: parsed.data }
    : { ok: false, reason: "error", message: "We couldn't read your coaches. Please retry." };
}

/** Accepts or declines a coach's invitation. Accepting lets the coach see the member's training. */
export async function respondToCoachInvite(coachId: string, accept: boolean): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return SIGNED_OUT;
  const { error } = await supabase.rpc("respond_coach_invite", { p_coach_id: coachId, p_accept: accept });
  if (!error) return { ok: true, data: null };
  return /INVITE_NOT_FOUND/.test(error.message) ? GONE : failure(error);
}

/** Stops working with a coach. The coach no longer sees the member's training. */
export async function endCoaching(coachId: string): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  if (!supabase || !userId) return SIGNED_OUT;
  const { error } = await supabase
    .from("coach_clients")
    .update({ status: "CANCELLED" })
    .eq("coach_id", coachId)
    .eq("client_id", userId);
  return error ? failure(error) : { ok: true, data: null };
}
