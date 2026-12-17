"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSuiteSession } from "../../lib/active-facility";
import { describeDbError, type ActionResult, type FormState } from "../../lib/form-state";
import { createServerSupabase } from "../../lib/supabase/server";
import { selectFacility } from "./facility";

const KNOWN = {
  USER_NOT_FOUND: "No GetPhysical account has that username. Ask them to check it in their app.",
  OWNER_ROLE_FIXED: "The owner's role can't be changed.",
  STAFF_NOT_FOUND: "That person is no longer on the team.",
  FORBIDDEN: "Only the owner or an admin can manage the team.",
  INVALID_EMAIL: "That doesn't look like an email address.",
  INVITE_NOT_FOUND: "That invitation is no longer waiting.",
  RATE_LIMITED: "You have added or invited 20 people in the last hour. Try again in a little while.",
};

const ROLE_WORDS = { ADMIN: "an admin", STAFF: "front-desk staff", COACH: "a coach" } as const;

const roleSchema = z.enum(["ADMIN", "STAFF", "COACH"], { message: "Choose a role" });

const staffSchema = z.object({
  /** An email address, or a GetPhysical username with or without the @. */
  who: z.string().trim().min(3, "Enter their email or GetPhysical username").max(254, "That is too long"),
  role: roleSchema,
});

/**
 * Give someone access to this venue in the suite, by email or by username.
 *
 * By email, someone who has no account yet gets an invitation that waits for them: they join the
 * team when they create an account with that address. By username the account must exist already.
 */
export async function addTeamMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = staffSchema.safeParse({ who: formData.get("who") ?? "", role: formData.get("role") });
  if (!parsed.success) return { status: "form_validation", message: parsed.error.issues[0]?.message };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const roleWords = ROLE_WORDS[parsed.data.role];

  const email = z.string().email().safeParse(parsed.data.who);
  if (email.success) {
    const { error } = await supabase.rpc("invite_facility_staff", {
      p_facility_id: active.id,
      p_email: email.data,
      p_role: parsed.data.role,
    });
    if (error) {
      return {
        status: error.message.includes("INVALID_EMAIL") ? "form_validation" : "error",
        message: describeDbError(error, KNOWN, "We couldn't invite that person. Please retry."),
      };
    }
    revalidatePath("/settings");
    // The answer is the same whether or not the address has an account, so it reveals nothing.
    return {
      status: "success",
      message: `Invitation saved. ${email.data} joins as ${roleWords} once they accept it in the Business Suite, or, without an account yet, once they create one with that address and confirm it.`,
    };
  }

  const username = parsed.data.who.replace(/^@/, "");
  if (username.length > 30) return { status: "form_validation", message: "That username is too long" };
  const { data, error } = await supabase.rpc("add_facility_staff", {
    p_facility_id: active.id,
    p_username: username,
    p_role: parsed.data.role,
  });
  if (error) {
    return {
      status: error.message.includes("USER_NOT_FOUND") ? "form_validation" : "error",
      message: describeDbError(
        error,
        {
          ...KNOWN,
          USER_NOT_FOUND: "No GetPhysical account has that username. Check it, or invite them by email instead.",
        },
        "We couldn't add that person. Please retry.",
      ),
    };
  }
  const result = z.object({ status: z.enum(["INVITED", "UPDATED"]), name: z.string() }).safeParse(data);
  const name = result.success ? result.data.name : "They";
  revalidatePath("/settings");
  if (result.success && result.data.status === "UPDATED") {
    return { status: "success", message: `${name} is now ${roleWords}.` };
  }
  return {
    status: "success",
    message: `Invitation sent to ${name}. They join as ${roleWords} once they accept it when they sign in to the Business Suite.`,
  };
}

/** Withdraw an invitation by email that has not been taken up. */
export async function cancelTeamInvite(inviteId: string): Promise<ActionResult> {
  const parsed = z.string().uuid().safeParse(inviteId);
  if (!parsed.success) return { ok: false, message: "That invitation could not be found." };
  await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("cancel_staff_invite", { p_invite_id: parsed.data });
  if (error)
    return { ok: false, message: describeDbError(error, KNOWN, "We couldn't withdraw that invitation. Please retry.") };
  revalidatePath("/settings");
  return { ok: true, message: "Invitation withdrawn." };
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

const inviteIdSchema = z.string().uuid();

/** The invited person accepts (joins that business's team) or declines an invitation. */
export async function respondToStaffInvite(inviteId: string, accept: boolean): Promise<ActionResult> {
  const id = inviteIdSchema.safeParse(inviteId);
  if (!id.success) return { ok: false, message: "That invitation is no longer open." };
  const supabase = await createServerSupabase();
  const { data: invites } = await supabase.rpc("my_staff_invitations");
  const invite = (invites ?? []).find((row) => row.invite_id === id.data);
  const { error } = await supabase.rpc("respond_staff_invite", { p_invite_id: id.data, p_accept: accept });
  if (error) {
    return {
      ok: false,
      message: describeDbError(
        error,
        { INVITE_NOT_FOUND: "That invitation is no longer open." },
        "We couldn't answer that invitation. Please retry.",
      ),
    };
  }
  if (accept && invite) {
    // Open the business they just joined.
    await selectFacility(invite.facility_id);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: accept ? "You're on the team." : "Invitation declined." };
}
