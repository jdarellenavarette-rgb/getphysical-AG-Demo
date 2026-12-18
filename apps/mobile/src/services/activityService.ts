import { z } from "zod";
import { activityRowSchema, type ActivityRow } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

const SIGNED_OUT = { ok: false, reason: "signed_out", message: "Sign in to see your activity." } as const;

/** The latest 100 entries of the last 90 days (`my_notifications()`). */
export async function loadActivity(): Promise<ServiceResult<ActivityRow[]>> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return SIGNED_OUT;
  const { data, error } = await supabase.rpc("my_notifications");
  if (error) return failure(error);
  const parsed = z.array(activityRowSchema).safeParse(data ?? []);
  return parsed.success
    ? { ok: true, data: parsed.data }
    : { ok: false, reason: "error", message: "We couldn't read your activity. Please retry." };
}

export async function markActivityRead(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return;
  await supabase.rpc("mark_notifications_read").then(
    () => undefined,
    () => undefined,
  );
}

/** Answers someone's request to follow the member's private profile. Declining removes the request. */
export async function answerFollowRequest(followerId: string, accept: boolean): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  if (!supabase || !userId) return SIGNED_OUT;
  const request = supabase.from("follows");
  const { data, error } = accept
    ? await request
        .update({ status: "ACCEPTED" })
        .eq("follower_id", followerId)
        .eq("followee_id", userId)
        .eq("status", "PENDING")
        .select("follower_id")
    : await request
        .delete()
        .eq("follower_id", followerId)
        .eq("followee_id", userId)
        .eq("status", "PENDING")
        .select("follower_id");
  if (error) return failure(error);
  return (data ?? []).length > 0
    ? { ok: true, data: null }
    : { ok: false, reason: "error", message: "This request is no longer open." };
}
