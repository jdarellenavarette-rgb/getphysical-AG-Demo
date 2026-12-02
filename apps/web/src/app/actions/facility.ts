"use server";

import { BUSINESS_KINDS, WORKSPACES, type BusinessKind } from "sodia-core";
import { LEGAL_VERSION } from "../../lib/legal/documents";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ACTIVE_FACILITY_COOKIE, requireSuiteSession } from "../../lib/active-facility";
import { describeDbError, type ActionResult } from "../../lib/form-state";
import { createServerSupabase } from "../../lib/supabase/server";

export interface FacilityFormState {
  status: "idle" | "form_validation" | "error";
  message?: string;
  fieldErrors?: Partial<Record<"name" | "kind" | "address" | "acceptTerms", string>>;
}

const createFacilitySchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(120, "Name is too long"),
  kind: z.enum(BUSINESS_KINDS as [BusinessKind, ...BusinessKind[]], { message: "Choose what you are opening" }),
  address: z.string().trim().max(200).default(""),
  acceptTerms: z.preprocess(
    (value) => value === "on",
    z.boolean().refine((accepted) => accepted, "Agree to the Business Terms to open a business"),
  ),
});

// Secure cookies are dropped on plain-http localhost by some browsers, so only require HTTPS in production.
const activeFacilityCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

/** Register a new facility (tenant). The caller becomes its OWNER via a DB trigger. */
export async function createFacility(_prev: FacilityFormState, formData: FormData): Promise<FacilityFormState> {
  const parsed = createFacilitySchema.safeParse({
    name: formData.get("name"),
    kind: formData.get("kind"),
    address: formData.get("address") ?? "",
    acceptTerms: formData.get("acceptTerms"),
  });
  if (!parsed.success) {
    const fieldErrors: FacilityFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "name" || key === "kind" || key === "address" || key === "acceptTerms")
        fieldErrors[key] = issue.message;
    }
    return { status: "form_validation", fieldErrors };
  }

  const workspace = WORKSPACES[parsed.data.kind];
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data, error } = await supabase
    .from("facilities")
    .insert({
      owner_id: auth.user.id,
      name: parsed.data.name,
      // The workspace decides the registry and the label the app shows; neither is typed in by hand.
      business_kind: parsed.data.kind,
      registry_type: workspace.registryType,
      address: parsed.data.address,
      category: workspace.category,
      // Which version of the Business Terms was accepted; the database stamps the time.
      terms_version: LEGAL_VERSION,
    })
    .select("id")
    .single();
  if (error) return { status: "error", message: "We couldn't create the business. Please retry." };

  (await cookies()).set(ACTIVE_FACILITY_COOKIE, data.id, activeFacilityCookieOptions);
  revalidatePath("/");
  redirect("/");
}

/** Switch which facility the suite operates on (must be one the user staffs). */
export async function selectFacility(facilityId: string): Promise<void> {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  // Staff can read their co-workers' rows too, so match on the caller as well.
  const { data } = await supabase
    .from("facility_staff")
    .select("facility_id")
    .eq("facility_id", facilityId)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (data) {
    (await cookies()).set(ACTIVE_FACILITY_COOKIE, facilityId, activeFacilityCookieOptions);
  }
}

/** Test mode only: give the signed-in person a ready-made demo venue and switch to it. */
export async function openDemoVenue(_prev: FacilityFormState, _formData: FormData): Promise<FacilityFormState> {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data, error } = await supabase.rpc("create_demo_venue");
  if (error || !data) {
    return {
      status: "error",
      message: error?.message.includes("DEMO_DISABLED")
        ? "Demo venues aren't available here."
        : "We couldn't set up the demo venue. Please retry.",
    };
  }
  (await cookies()).set(ACTIVE_FACILITY_COOKIE, data, activeFacilityCookieOptions);
  revalidatePath("/", "layout");
  redirect("/");
}

const lifecycleErrors = {
  FORBIDDEN: "Only the owner can do that.",
  OWNER_CANNOT_LEAVE: "The owner can't leave. Hand the business to someone on the team first, or close it.",
  STAFF_NOT_FOUND: "You are no longer on that team.",
};

/**
 * Close the business you are in. It stops being found in the app and stops selling; every record
 * is kept, and the owner can reopen it. Owner only.
 */
export async function closeBusiness(): Promise<ActionResult> {
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("close_facility", { p_facility_id: active.id });
  if (error)
    return {
      ok: false,
      message: describeDbError(error, lifecycleErrors, "We couldn't close the business. Please retry."),
    };
  (await cookies()).delete(ACTIVE_FACILITY_COOKIE);
  return { ok: true, message: `${active.name} is closed.` };
}

/** Reopen a business you closed. Plans stay switched off until you turn them back on. */
export async function reopenBusiness(facilityId: string): Promise<ActionResult> {
  const id = z.string().min(1).max(80).safeParse(facilityId);
  if (!id.success) return { ok: false, message: "That business could not be found." };
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("reopen_facility", { p_facility_id: id.data });
  if (error)
    return {
      ok: false,
      message: describeDbError(error, lifecycleErrors, "We couldn't reopen the business. Please retry."),
    };
  (await cookies()).set(ACTIVE_FACILITY_COOKIE, id.data, activeFacilityCookieOptions);
  return { ok: true, message: "Reopened. Switch your plans back on when you are ready to sell." };
}

/** Take yourself off the team of the business you are in. */
export async function leaveBusiness(): Promise<ActionResult> {
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("leave_team", { p_facility_id: active.id });
  if (error)
    return { ok: false, message: describeDbError(error, lifecycleErrors, "We couldn't do that. Please retry.") };
  (await cookies()).delete(ACTIVE_FACILITY_COOKIE);
  return { ok: true, message: `You have left ${active.name}.` };
}

/** Take the demo workspaces off your account. Opening the demo again brings them back. */
export async function removeDemoWorkspaces(): Promise<ActionResult> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("remove_demo_workspaces");
  if (error) return { ok: false, message: "We couldn't remove the demo workspaces. Please retry." };
  (await cookies()).delete(ACTIVE_FACILITY_COOKIE);
  return {
    ok: true,
    message: Number(data ?? 0) > 0 ? "Demo workspaces removed." : "There were no demo workspaces to remove.",
  };
}
