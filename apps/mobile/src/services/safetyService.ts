import type { ContentReportInput } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

export interface BlockedPerson {
  id: string;
  name: string;
  username: string | null;
  avatar: string;
}

const NOT_CONFIGURED = { ok: false, reason: "error", message: "This is unavailable in this build." } as const;
const SIGNED_OUT = { ok: false, reason: "signed_out", message: "Sign in first." } as const;

/** Sends a report of a person, post, story, comment or message to the GetPhysical team. */
export async function reportContent(input: ContentReportInput): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  if (!(await getSessionUserId())) return SIGNED_OUT;
  const { error } = await supabase.rpc("report_content", {
    p_kind: input.kind,
    p_target_id: input.targetId,
    p_reason: input.reason,
    ...(input.details ? { p_details: input.details } : {}),
  });
  if (!error) return { ok: true, data: null };
  if (/RATE_LIMITED/.test(error.message)) {
    return { ok: false, reason: "error", message: "You've sent a lot of reports this hour. Try again later." };
  }
  if (/NOT_FOUND/.test(error.message)) {
    return { ok: false, reason: "error", message: "That's no longer there, so it can't be reported." };
  }
  return failure(error);
}

export async function loadBlockedPeople(): Promise<ServiceResult<BlockedPerson[]>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  if (!(await getSessionUserId())) return SIGNED_OUT;
  const { data, error } = await supabase.rpc("my_blocked_people");
  if (error) return failure(error);
  return {
    ok: true,
    data: (data ?? []).map((p) => ({ id: p.id, name: p.name, username: p.username, avatar: p.avatar_url ?? "" })),
  };
}

export async function setBlocked(userId: string, blocked: boolean): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  if (!(await getSessionUserId())) return SIGNED_OUT;
  const { error } = blocked
    ? await supabase.rpc("block_user", { p_user_id: userId })
    : await supabase.rpc("unblock_user", { p_user_id: userId });
  if (!error) return { ok: true, data: null };
  if (/RATE_LIMITED/.test(error.message)) {
    return { ok: false, reason: "error", message: "Too many changes this hour. Try again later." };
  }
  return failure(error);
}
