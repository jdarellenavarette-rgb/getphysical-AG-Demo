import { withScheme, type ProfileEditInput } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { markSignOutRequested } from "../lib/signOutIntent";
import { failure, type ServiceResult } from "./serviceResult";

/** Changing your own profile, and closing your account. */

export async function updateMyProfile(
  input: ProfileEditInput,
): Promise<ServiceResult<null> | { ok: false; reason: "username_taken"; message: string }> {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  if (!supabase || !userId) return { ok: false, reason: "signed_out", message: "Sign in to edit your profile." };
  const { error } = await supabase
    .from("profiles")
    .update({
      first_name: input.firstName,
      last_name: input.lastName,
      name: `${input.firstName} ${input.lastName}`,
      username: input.username,
      bio: input.bio || null,
      city: input.city || null,
      website_url: withScheme(input.website) || null,
      sports: input.sports.length ? input.sports : null,
    })
    .eq("id", userId);
  if (!error) return { ok: true, data: null };
  if (error.code === "23505") return { ok: false, reason: "username_taken", message: "That username is taken." };
  return failure(error);
}

/** Deletes the account for good, then signs out on this phone. */
export async function deleteMyAccount(): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) {
    return { ok: false, reason: "signed_out", message: "Sign in to delete your account." };
  }
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    if (/OWNS_BUSINESS/.test(error.message)) {
      return {
        ok: false,
        reason: "forbidden",
        message: "You own a business. Transfer it to someone else in the Business Suite first.",
      };
    }
    if (/RATE_LIMITED/.test(error.message)) {
      return { ok: false, reason: "error", message: "Too many tries. Wait a while and retry." };
    }
    return failure(error);
  }
  // The account is closed on the server; leave nothing of it on this phone either.
  markSignOutRequested();
  await supabase.auth.signOut({ scope: "local" });
  return { ok: true, data: null };
}
