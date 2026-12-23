import { EXPLICIT_COLUMNS, type SodiaPostRow } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

/** One person's posts, for their profile. What a viewer may see is decided by the database's rules. */

/** Posts per page of a profile grid; older ones load as the viewer scrolls. */
export const PROFILE_PAGE = 30;
const signedOut = { ok: false, reason: "signed_out", message: "Sign in to see posts." } as const;

async function client() {
  const supabase = getSupabase();
  return supabase && (await getSessionUserId()) ? supabase : null;
}

/** Their newest posts (or those older than `before`). */
export async function loadUserPosts(userId: string, before?: string): Promise<ServiceResult<SodiaPostRow[]>> {
  const supabase = await client();
  if (!supabase) return signedOut;
  const query = supabase.from("sodia_posts").select(EXPLICIT_COLUMNS.SODIA_POSTS).eq("user_id", userId);
  const { data, error } = await (before ? query.lt("created_at", before) : query)
    .order("created_at", { ascending: false })
    .limit(PROFILE_PAGE);
  return error ? failure(error) : { ok: true, data };
}

/** Their shared lifts that set a personal best, newest first. */
export async function loadUserBests(userId: string): Promise<ServiceResult<SodiaPostRow[]>> {
  const supabase = await client();
  if (!supabase) return signedOut;
  const { data, error } = await supabase
    .from("sodia_posts")
    .select(EXPLICIT_COLUMNS.SODIA_POSTS)
    .eq("user_id", userId)
    .eq("stamp->>type", "lift")
    .eq("stamp->>isPR", "true")
    .order("created_at", { ascending: false })
    .limit(20);
  return error ? failure(error) : { ok: true, data };
}
