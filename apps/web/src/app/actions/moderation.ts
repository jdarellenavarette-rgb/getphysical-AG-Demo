"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PROBLEM_STATUSES, type ProblemStatus } from "sodia-core";
import { requireSuiteSession } from "../../lib/active-facility";
import { describeDbError, type ActionResult } from "../../lib/form-state";
import { createServerSupabase } from "../../lib/supabase/server";

const KNOWN = {
  REPORT_NOT_FOUND: "That report no longer exists.",
  CANNOT_TAKE_DOWN: "People and messages can't be taken down here.",
  FORBIDDEN: "Only the GetPhysical team can do this.",
};
const idSchema = z.number().int().positive();

/** The GetPhysical team marks a content report as seen, resolved, or new again. */
export async function setContentReportStatus(id: number, status: ProblemStatus): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  const parsedStatus = z.enum(PROBLEM_STATUSES).safeParse(status);
  if (!parsedId.success || !parsedStatus.success) return { ok: false, message: "That change isn't possible." };
  await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("set_content_report_status", {
    p_id: parsedId.data,
    p_status: parsedStatus.data,
  });
  if (error)
    return { ok: false, message: describeDbError(error, KNOWN, "We couldn't update that report. Please retry.") };
  revalidatePath("/admin/content-reports");
  return { ok: true, message: "Updated." };
}

/** Takes a reported post, story or comment down for everyone, and resolves its reports. */
export async function takeDownReportedContent(id: number): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, message: "That change isn't possible." };
  await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("take_down_reported_content", { p_id: parsedId.data });
  if (error) return { ok: false, message: describeDbError(error, KNOWN, "We couldn't take that down. Please retry.") };
  revalidatePath("/admin/content-reports");
  return { ok: true, message: "Taken down." };
}
