import { z } from "zod";
import { hasAcceptedCurrentTerms, LEGAL_VERSION, legalAcceptanceRowSchema, type ProfileSetupInput } from "sodia-core";
import { markSignOutRequested } from "../lib/signOutIntent";
import { getSupabase } from "../lib/supabase";
import { unregisterPush } from "./pushService";

export type AuthResult = { ok: true } | { ok: false; message: string; field?: "email" | "code" | "username" };

function client() {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured for this build");
  return supabase;
}

/** Emails a one-time code to the address (creates the account on first use). */
export async function sendEmailCode(email: string): Promise<AuthResult> {
  const { error } = await client().auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (!error) return { ok: true };
  if (error.status === 429) return { ok: false, message: "Too many codes requested. Wait a minute and try again." };
  return { ok: false, field: "email", message: "We couldn't send a code to that address." };
}

export async function verifyEmailCode(email: string, code: string): Promise<AuthResult> {
  const { error } = await client().auth.verifyOtp({ email, token: code, type: "email" });
  if (!error) return { ok: true };
  return {
    ok: false,
    field: "code",
    message: error.status === 429 ? "Too many attempts. Request a new code." : "That code is wrong or has expired.",
  };
}

/** A database without the consent record yet (its migration not applied): the app keeps working without it. */
function consentNotInstalled(error: { code?: string; message: string }): boolean {
  return error.code === "PGRST202" || error.code === "42883" || /Could not find the function/.test(error.message);
}

/**
 * What the signed-in user still has to do before using the app: finish their profile (name,
 * username, date of birth), or accept the current Terms of Service and Privacy Notice.
 * "unknown" when the check could not be made (no connection): the caller keeps what it knew.
 */
export async function pendingAccountStep(): Promise<"profile" | "terms" | "unknown" | null> {
  const supabase = client();
  const [profile, acceptances] = await Promise.all([
    supabase.rpc("get_my_profile"),
    supabase.rpc("my_legal_acceptances"),
  ]);
  if (profile.error) return "unknown";
  if (!profile.data) return "profile";
  const data = profile.data;
  if (!data.username || !data.dob || !data.first_name) return "profile";
  if (acceptances.error) return consentNotInstalled(acceptances.error) ? null : "unknown";
  const rows = z.array(legalAcceptanceRowSchema).safeParse(acceptances.data ?? []);
  return rows.success && hasAcceptedCurrentTerms(rows.data) ? null : "terms";
}

/** Records that the signed-in user accepts the current Terms of Service and Privacy Notice. */
export async function acceptCurrentTerms(): Promise<AuthResult> {
  const { error } = await client().rpc("accept_legal_documents", { p_version: LEGAL_VERSION, p_source: "APP" });
  if (!error || consentNotInstalled(error)) return { ok: true };
  return { ok: false, message: "We couldn't save that. Check your connection and retry." };
}

/** Names already known from the auth provider (Google) or the profile row. */
export async function getProfileDraft(): Promise<{ firstName: string; lastName: string }> {
  const supabase = client();
  const [{ data: profile }, { data: auth }] = await Promise.all([
    supabase.rpc("get_my_profile"),
    supabase.auth.getUser(),
  ]);
  const meta = (auth.user?.user_metadata ?? {}) as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const fullName = text(meta.full_name) || text(meta.name);
  const [firstFromFull = "", ...rest] = fullName.split(/\s+/);
  return {
    firstName: profile?.first_name || text(meta.first_name) || text(meta.given_name) || firstFromFull,
    lastName: profile?.last_name || text(meta.last_name) || text(meta.family_name) || rest.join(" "),
  };
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const { data } = await client().from("profiles").select("id").eq("username", username).maybeSingle();
  return !data;
}

export async function completeProfile(input: ProfileSetupInput): Promise<AuthResult> {
  const supabase = client();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Your session expired. Sign in again." };
  const { error } = await supabase
    .from("profiles")
    .update({
      first_name: input.firstName,
      last_name: input.lastName,
      name: `${input.firstName} ${input.lastName}`,
      username: input.username,
      dob: input.dob,
    })
    .eq("id", auth.user.id);
  // The terms were accepted on the same screen; recording it is part of finishing setup.
  if (!error) return acceptCurrentTerms();
  if (error.code === "23505") return { ok: false, field: "username", message: "That username was just taken." };
  if (error.message.includes("DOB_LOCKED"))
    return { ok: false, message: "Your date of birth is already set. Contact support to change it." };
  return { ok: false, message: "We couldn't save your profile. Please retry." };
}

export async function signOut(): Promise<void> {
  markSignOutRequested();
  const supabase = getSupabase();
  if (supabase) {
    // While still signed in: stop this phone receiving the account's notifications.
    await unregisterPush();
    await supabase.auth.signOut();
  }
}
