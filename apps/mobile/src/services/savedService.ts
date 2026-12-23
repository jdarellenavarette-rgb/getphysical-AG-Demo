import { EXPLICIT_COLUMNS, type SodiaPostRow } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

const signedOut = { ok: false, reason: "signed_out", message: "Sign in to save posts." } as const;

async function session() {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  return supabase && userId ? { supabase, userId } : null;
}

/** The ids of the posts the member saved, newest save first. */
export async function loadSavedIds(): Promise<ServiceResult<string[]>> {
  const s = await session();
  if (!s) return signedOut;
  const { data, error } = await s.supabase
    .from("saved_posts")
    .select("post_id")
    .order("created_at", { ascending: false })
    .limit(500);
  return error ? failure(error) : { ok: true, data: data.map((row) => row.post_id) };
}

/** The saved posts themselves, in the order saved (ones since deleted or hidden from them drop out). */
export async function loadSavedPosts(ids: readonly string[]): Promise<ServiceResult<SodiaPostRow[]>> {
  const s = await session();
  if (!s) return signedOut;
  if (ids.length === 0) return { ok: true, data: [] };
  const { data, error } = await s.supabase
    .from("sodia_posts")
    .select(EXPLICIT_COLUMNS.SODIA_POSTS)
    .in("id", [...ids]);
  if (error) return failure(error);
  return { ok: true, data: ids.flatMap((id) => data.filter((p) => p.id === id)) };
}

export async function setSaved(postId: string, saved: boolean): Promise<ServiceResult<null>> {
  const s = await session();
  if (!s) return signedOut;
  const table = s.supabase.from("saved_posts");
  const { error } = saved
    ? await table.insert({ post_id: postId })
    : await table.delete().eq("post_id", postId).eq("user_id", s.userId);
  return error && !/duplicate key/.test(error.message) ? failure(error) : { ok: true, data: null };
}
