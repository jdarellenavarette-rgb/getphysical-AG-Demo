"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSuiteSession } from "../../lib/active-facility";
import { describeDbError, type ActionResult, type FormState } from "../../lib/form-state";
import { createServerSupabase } from "../../lib/supabase/server";

const optional = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => value || null);

const contactSchema = z.object({
  fullName: z.string().trim().min(1, "Enter their name").max(120, "That name is too long"),
  phone: optional(32, "That number is too long"),
  email: z.union([z.literal(""), z.string().trim().email("That email doesn't look right").max(254)]),
});

/**
 * Add someone who is not on the GetPhysical app yet: a walk-in, or a regular who books by phone.
 * If they later join with the same confirmed email, the record is matched to their account.
 */
export async function addDeskContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = contactSchema.safeParse({
    fullName: formData.get("fullName") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
  });
  if (!parsed.success) return { status: "form_validation", message: parsed.error.issues[0]?.message };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("facility_imported_members").insert({
    facility_id: active.id,
    full_name: parsed.data.fullName,
    phone: parsed.data.phone,
    email: parsed.data.email || null,
    source: "DESK",
  });
  if (error) {
    if (error.code === "23505") {
      return { status: "form_validation", message: `${parsed.data.fullName} is already on your list.` };
    }
    return { status: "error", message: describeDbError(error, {}, "We couldn't add that person. Please retry.") };
  }
  return {
    status: "success",
    message: `${parsed.data.fullName} is on your list. You can book and note things for them now.`,
  };
}

const contactEditSchema = z.object({
  name: z.string().trim().min(1, "Enter their name").max(120, "That name is too long"),
  phone: z
    .string()
    .trim()
    .max(32, "That number is too long")
    .transform((value) => value || null),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email address").max(254)]),
});

/** Correct a contact's name, mobile or email. */
export async function updateContact(contactId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const id = z.string().uuid().safeParse(contactId);
  if (!id.success) return { status: "error", message: "That record could not be found." };
  const parsed = contactEditSchema.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
  });
  if (!parsed.success) return { status: "form_validation", message: parsed.error.issues[0]?.message };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("facility_imported_members")
    .update({ full_name: parsed.data.name, phone: parsed.data.phone, email: parsed.data.email || null })
    .eq("id", id.data)
    .eq("facility_id", active.id)
    .select("id");
  if (error) {
    return {
      status: error.code === "23505" ? "form_validation" : "error",
      message:
        error.code === "23505"
          ? "Someone with the same name and contact details is already on your list."
          : "We couldn't save that. Please retry.",
    };
  }
  if (data.length === 0) return { status: "error", message: "That record is no longer on your list." };
  return { status: "success", message: "Details saved." };
}

const CLAIM_ERRORS = {
  ALREADY_LINKED: "That person or that record is already linked to someone. Nothing was changed.",
  CLAIM_ALREADY_DECIDED: "Someone on your team has already answered this.",
  FORBIDDEN: "You can't answer this for this business.",
};

/** Confirms or turns down a person's "this record is me". Confirming joins the record to their account. */
export async function decideContactClaim(claimId: string, confirm: boolean): Promise<ActionResult> {
  const id = z.string().uuid().safeParse(claimId);
  if (!id.success) return { ok: false, message: "That request is no longer open." };
  await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("decide_contact_claim", { p_claim_id: id.data, p_confirm: confirm });
  if (error)
    return { ok: false, message: describeDbError(error, CLAIM_ERRORS, "We couldn't save that. Please retry.") };
  revalidatePath("/members");
  return { ok: true, message: confirm ? "Linked." : "Turned down." };
}
