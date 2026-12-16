"use server";

import { z } from "zod";
import { requireSuiteSession } from "../../lib/active-facility";
import { describeDbError, type ActionResult, type FormState } from "../../lib/form-state";
import { createServerSupabase } from "../../lib/supabase/server";

const KNOWN = {
  USER_NOT_FOUND: "No GetPhysical account has that username. Ask them to check it in their app.",
  OWNER_ROLE_FIXED: "The owner's role can't be changed.",
  STAFF_NOT_FOUND: "That person is no longer on the team.",
  FORBIDDEN: "Only the owner or an admin can manage the team.",
};

const ROLE_WORDS = { ADMIN: "an admin", STAFF: "front-desk staff", COACH: "a coach" } as const;

const staffSchema = z.object({
  username: z
    .string()
    .trim()
    .transform((value) => value.replace(/^@/, ""))
    .pipe(z.string().min(3, "Enter their GetPhysical username").max(30, "That username is too long")),
  role: z.enum(["ADMIN", "STAFF", "COACH"], { message: "Choose a role" }),
});

/** Give someone access to this venue in the suite, or change the role of someone already on the team. */
export async function addTeamMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = staffSchema.safeParse({ username: formData.get("username") ?? "", role: formData.get("role") });
  if (!parsed.success) return { status: "form_validation", message: parsed.error.issues[0]?.message };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("add_facility_staff", {
    p_facility_id: active.id,
    p_username: parsed.data.username,
    p_role: parsed.data.role,
  });
  if (error) {
    return {
      status: error.message.includes("USER_NOT_FOUND") ? "form_validation" : "error",
      message: describeDbError(error, KNOWN, "We couldn't add that person. Please retry."),
    };
  }
  const result = z.object({ name: z.string() }).safeParse(data);
  const name = result.success ? result.data.name : "They";
  return { status: "success", message: `${name} can now sign in here as ${ROLE_WORDS[parsed.data.role]}.` };
}

/** Take away someone's access to this venue. */
export async function removeTeamMember(userId: string): Promise<ActionResult> {
  const parsed = z.string().uuid().safeParse(userId);
  if (!parsed.success) return { ok: false, message: "That person could not be found." };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("remove_facility_staff", { p_facility_id: active.id, p_user_id: parsed.data });
  if (error)
    return { ok: false, message: describeDbError(error, KNOWN, "We couldn't remove that person. Please retry.") };
  return { ok: true, message: "Removed from the team." };
}

/** Hand the business to someone already on the team. The previous owner stays on as an admin. Owner only. */
export async function makeOwner(userId: string): Promise<ActionResult> {
  const parsed = z.string().uuid().safeParse(userId);
  if (!parsed.success) return { ok: false, message: "That person could not be found." };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("transfer_facility_ownership", {
    p_facility_id: active.id,
    p_new_owner: parsed.data,
  });
  if (error) {
    return {
      ok: false,
      message: describeDbError(
        error,
        { ...KNOWN, FORBIDDEN: "Only the owner can hand the business over." },
        "We couldn't hand the business over. Please retry.",
      ),
    };
  }
  return { ok: true, message: "Ownership handed over." };
}

/** Change what someone on the team can do. The owner's role is changed only by handing the business over. */
export async function changeTeamRole(userId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const id = z.string().uuid().safeParse(userId);
  const role = z.enum(["ADMIN", "STAFF", "COACH"]).safeParse(formData.get("role"));
  if (!id.success || !role.success) return { status: "form_validation", message: "Choose a role" };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("facility_staff")
    .update({ role: role.data })
    .eq("facility_id", active.id)
    .eq("user_id", id.data)
    .select("user_id");
  if (error)
    return { status: "error", message: describeDbError(error, KNOWN, "We couldn't change the role. Please retry.") };
  if (data.length === 0)
    return { status: "error", message: "Only the owner or an admin can change roles, and not the owner's." };
  return { status: "success", message: `Now ${ROLE_WORDS[role.data]}.` };
}
