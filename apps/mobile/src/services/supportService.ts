import { Platform } from "react-native";
import type { ProblemReportInput } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

/** Sends a problem, an idea or a question to the GetPhysical team. */
export async function sendProblemReport(input: ProblemReportInput, facilityId?: string): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: "error", message: "Reporting is unavailable in this build." };
  if (!(await getSessionUserId())) return { ok: false, reason: "signed_out", message: "Sign in to send a report." };
  const { error } = await supabase.rpc("submit_problem_report", {
    p_source: "APP",
    p_topic: input.topic,
    p_message: input.message,
    p_may_contact: input.mayContact,
    p_context: { platform: Platform.OS },
    ...(facilityId ? { p_facility_id: facilityId } : {}),
  });
  if (!error) return { ok: true, data: null };
  if (/RATE_LIMITED/.test(error.message)) {
    return { ok: false, reason: "error", message: "You have sent 10 reports in the last hour. Try again later." };
  }
  return failure(error);
}
