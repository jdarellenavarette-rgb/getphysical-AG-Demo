"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSuiteSession } from "../../lib/active-facility";
import { describeDbError, type ActionResult, type FormState } from "../../lib/form-state";
import { createServerSupabase } from "../../lib/supabase/server";

const planSchema = z.enum(["FREE", "PRO"]);
const KNOWN = {
  FORBIDDEN: "Only the GetPhysical team can change plans.",
  BUSINESS_NOT_FOUND: "That business could not be found.",
  USER_NOT_FOUND: "No account has that username.",
};

/** GetPhysical team only: switch a business between the free plan and PRO (no member limit). */
export async function setBusinessPlan(facilityId: string, plan: "FREE" | "PRO"): Promise<ActionResult> {
  const parsed = z.object({ facilityId: z.string().min(1).max(80), plan: planSchema }).safeParse({ facilityId, plan });
  if (!parsed.success) return { ok: false, message: "That change isn't possible." };
  await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("admin_set_business_plan", {
    p_facility_id: parsed.data.facilityId,
    p_plan: parsed.data.plan,
  });
  if (error) return { ok: false, message: describeDbError(error, KNOWN, "We couldn't change the plan. Please retry.") };
  revalidatePath("/admin/plans");
  return { ok: true, message: parsed.data.plan === "PRO" ? "Now on PRO." : "Back on the free plan." };
}

/** GetPhysical team only: set a coach's own plan, found by username. */
export async function setCoachPlan(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({ username: z.string().trim().min(3).max(25), plan: planSchema })
    .safeParse({ username: formData.get("username"), plan: formData.get("plan") });
  if (!parsed.success) return { status: "form_validation", message: "Enter a username and choose a plan." };
  await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("admin_set_coach_plan", {
    p_username: parsed.data.username,
    p_plan: parsed.data.plan,
  });
  if (error) {
    return { status: "error", message: describeDbError(error, KNOWN, "We couldn't change the plan. Please retry.") };
  }
  return {
    status: "success",
    message: `${data} is now on the ${parsed.data.plan === "PRO" ? "PRO" : "free"} coach plan.`,
  };
}
