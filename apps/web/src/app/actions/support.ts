"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PROBLEM_STATUSES, problemReportInputSchema, type ProblemStatus } from "sodia-core";
import { requireSuiteSession } from "../../lib/active-facility";
import { describeDbError, type ActionResult, type FormState } from "../../lib/form-state";
import { createServerSupabase } from "../../lib/supabase/server";

const KNOWN = {
  RATE_LIMITED: "You have sent 10 reports in the last hour. Try again in a little while.",
  FORBIDDEN: "You can only report a problem for a business you work at.",
  REPORT_NOT_FOUND: "That report no longer exists.",
};

/** Sends a problem, an idea or a question to the GetPhysical team, on behalf of the active business. */
export async function submitProblemReport(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = problemReportInputSchema.safeParse({
    topic: formData.get("topic"),
    message: formData.get("message") ?? "",
    mayContact: formData.get("mayContact") === "on",
  });
  if (!parsed.success) return { status: "form_validation", message: parsed.error.issues[0]?.message };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const page = z.string().max(80).safeParse(formData.get("page"));
  const { error } = await supabase.rpc("submit_problem_report", {
    p_source: "SUITE",
    p_topic: parsed.data.topic,
    p_message: parsed.data.message,
    p_facility_id: active.id,
    p_may_contact: parsed.data.mayContact,
    p_context: { platform: "web", ...(page.success && page.data ? { page: page.data } : {}) },
  });
  if (error) return { status: "error", message: describeDbError(error, KNOWN, "We couldn't send that. Please retry.") };
  return {
    status: "success",
    message: parsed.data.mayContact
      ? "Sent. Thank you. We read every report and reply by email when we need more detail."
      : "Sent. Thank you. We read every report.",
  };
}

const statusSchema = z.enum(PROBLEM_STATUSES);

/** The GetPhysical team marks a report as seen, resolved, or new again. */
export async function setProblemReportStatus(id: number, status: ProblemStatus): Promise<ActionResult> {
  const parsedStatus = statusSchema.safeParse(status);
  const parsedId = z.number().int().positive().safeParse(id);
  if (!parsedStatus.success || !parsedId.success) return { ok: false, message: "That change isn't possible." };
  await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("set_problem_report_status", {
    p_id: parsedId.data,
    p_status: parsedStatus.data,
  });
  if (error)
    return { ok: false, message: describeDbError(error, KNOWN, "We couldn't update that report. Please retry.") };
  revalidatePath("/admin/reports");
  return { ok: true, message: "Updated." };
}
