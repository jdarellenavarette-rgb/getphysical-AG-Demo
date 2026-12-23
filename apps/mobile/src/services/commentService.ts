import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

/** Comments on members' posts: replies one level deep, and likes, in their account. */

export interface PostComment {
  id: string;
  userId: string;
  author: string;
  avatar: string;
  text: string;
  createdAt: string;
  /** The comment this one replies to; null for a top-level comment. */
  parentId: string | null;
  likes: number;
  likedByMe: boolean;
}

const signedOut = { ok: false, reason: "signed_out", message: "Sign in to comment." } as const;

async function session() {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  return supabase && userId ? { supabase, userId } : null;
}

const explain = (error: { message: string }, what: string): ServiceResult<never> =>
  /RATE_LIMITED/.test(error.message)
    ? { ok: false, reason: "error", message: `You've ${what} a lot in the last hour. Try again later.` }
    : /row-level security/.test(error.message) && what === "commented"
      ? { ok: false, reason: "forbidden", message: "Comments are turned off for this post." }
      : failure(error);

export async function loadComments(postId: string): Promise<ServiceResult<PostComment[]>> {
  const s = await session();
  if (!s) return signedOut;
  const { data, error } = await s.supabase
    .from("sodia_post_comments")
    .select("id, user_id, body, created_at, parent_id, profiles(name, username, avatar_url)")
    .eq("post_id", postId)
    .order("created_at", { ascending: true })
    .limit(300);
  if (error) return failure(error);
  const ids = data.map((row) => row.id);
  const likes =
    ids.length > 0
      ? await s.supabase.from("sodia_comment_likes").select("comment_id, user_id").in("comment_id", ids)
      : { data: [] as { comment_id: string; user_id: string }[], error: null };
  if (likes.error) return failure(likes.error);
  return {
    ok: true,
    data: data.map((row) => {
      const mine = likes.data.filter((l) => l.comment_id === row.id);
      return {
        id: row.id,
        userId: row.user_id,
        author: row.profiles?.name || row.profiles?.username || "Athlete",
        avatar: row.profiles?.avatar_url ?? "",
        text: row.body,
        createdAt: row.created_at ?? new Date().toISOString(),
        parentId: row.parent_id,
        likes: mine.length,
        likedByMe: mine.some((l) => l.user_id === s.userId),
      };
    }),
  };
}

export async function addComment(
  postId: string,
  body: string,
  parentId: string | null = null,
): Promise<ServiceResult<{ id: string; createdAt: string }>> {
  const s = await session();
  if (!s) return signedOut;
  const { data, error } = await s.supabase
    .from("sodia_post_comments")
    .insert({ post_id: postId, body, parent_id: parentId })
    .select("id, created_at")
    .single();
  if (error) return explain(error, "commented");
  return { ok: true, data: { id: data.id, createdAt: data.created_at ?? new Date().toISOString() } };
}

export async function deleteComment(commentId: string): Promise<ServiceResult<null>> {
  const s = await session();
  if (!s) return signedOut;
  const { error } = await s.supabase.from("sodia_post_comments").delete().eq("id", commentId);
  return error ? failure(error) : { ok: true, data: null };
}

export async function setCommentLike(commentId: string, liked: boolean): Promise<ServiceResult<null>> {
  const s = await session();
  if (!s) return signedOut;
  const table = s.supabase.from("sodia_comment_likes");
  const { error } = liked
    ? await table.insert({ comment_id: commentId })
    : await table.delete().eq("comment_id", commentId).eq("user_id", s.userId);
  return error && !/duplicate key/.test(error.message) ? explain(error, "liked comments") : { ok: true, data: null };
}
