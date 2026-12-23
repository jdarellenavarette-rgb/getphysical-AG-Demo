import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

/** Views, hearts, comments and mutes on stories, as on Instagram. */
export interface StoryComment {
  id: string;
  storyId: string;
  userId: string;
  name: string;
  avatar: string | null;
  text: string;
  createdAt: string;
}

export interface StoryViewer {
  userId: string;
  name: string;
  avatar: string | null;
  viewedAt: string;
  liked: boolean;
}

const signedOut = { ok: false, reason: "signed_out", message: "Sign in to do this." } as const;

async function session() {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  return supabase && userId ? { supabase, userId } : null;
}

/** Which of these stories you viewed and liked, and whom you muted. */
export async function loadMine(
  storyIds: readonly string[],
): Promise<
  ServiceResult<{ viewed: string[]; liked: string[]; muted: string[]; commentCounts: Record<string, number> }>
> {
  const s = await session();
  if (!s) return signedOut;
  const ids = [...storyIds].slice(0, 300);
  const none = Promise.resolve({ data: [] as { story_id: string }[], error: null });
  const [views, likes, mutes, comments] = await Promise.all([
    ids.length ? s.supabase.from("story_views").select("story_id").eq("viewer_id", s.userId).in("story_id", ids) : none,
    ids.length ? s.supabase.from("story_likes").select("story_id").eq("user_id", s.userId).in("story_id", ids) : none,
    s.supabase.from("story_mutes").select("muted_id").eq("user_id", s.userId).limit(500),
    ids.length ? s.supabase.from("story_comments").select("story_id").in("story_id", ids).limit(3000) : none,
  ]);
  const error = views.error ?? likes.error ?? mutes.error ?? comments.error;
  if (error) return failure(error);
  const commentCounts: Record<string, number> = {};
  for (const row of comments.data ?? []) commentCounts[row.story_id] = (commentCounts[row.story_id] ?? 0) + 1;
  return {
    ok: true,
    data: {
      viewed: (views.data ?? []).map((r) => r.story_id),
      liked: (likes.data ?? []).map((r) => r.story_id),
      muted: (mutes.data ?? []).map((r) => r.muted_id),
      commentCounts,
    },
  };
}

/** Counts you as having seen someone else's story (once). */
export async function recordView(storyId: string): Promise<void> {
  const s = await session();
  if (!s) return;
  const { error } = await s.supabase.from("story_views").insert({ story_id: storyId });
  if (error && !/duplicate key/.test(error.message)) return;
}

export async function setStoryLike(storyId: string, liked: boolean): Promise<ServiceResult<null>> {
  const s = await session();
  if (!s) return signedOut;
  const table = s.supabase.from("story_likes");
  const { error } = liked
    ? await table.insert({ story_id: storyId })
    : await table.delete().eq("story_id", storyId).eq("user_id", s.userId);
  return error && !/duplicate key/.test(error.message) ? failure(error) : { ok: true, data: null };
}

export async function loadStoryComments(storyId: string): Promise<ServiceResult<StoryComment[]>> {
  const s = await session();
  if (!s) return signedOut;
  const { data, error } = await s.supabase
    .from("story_comments")
    .select("id, story_id, user_id, body, created_at")
    .eq("story_id", storyId)
    .order("created_at", { ascending: true })
    .limit(300);
  if (error) return failure(error);
  const people = [...new Set(data.map((c) => c.user_id))];
  const { data: profiles } = people.length
    ? await s.supabase.from("profiles").select("id, name, avatar_url").in("id", people)
    : { data: [] as { id: string; name: string; avatar_url: string | null }[] };
  return {
    ok: true,
    data: data.map((c) => {
      const who = profiles?.find((p) => p.id === c.user_id);
      return {
        id: c.id,
        storyId: c.story_id,
        userId: c.user_id,
        name: who?.name ?? "Member",
        avatar: who?.avatar_url ?? null,
        text: c.body,
        createdAt: c.created_at,
      };
    }),
  };
}

export async function addStoryComment(storyId: string, body: string): Promise<ServiceResult<string>> {
  const s = await session();
  if (!s) return signedOut;
  const { data, error } = await s.supabase
    .from("story_comments")
    .insert({ story_id: storyId, body })
    .select("id")
    .single();
  if (error) {
    if (/RATE_LIMITED/.test(error.message)) {
      return { ok: false, reason: "error", message: "You're commenting a lot. Try again in a while." };
    }
    return failure(error);
  }
  return { ok: true, data: data.id };
}

export async function deleteStoryComment(commentId: string): Promise<ServiceResult<null>> {
  const s = await session();
  if (!s) return signedOut;
  const { error } = await s.supabase.from("story_comments").delete().eq("id", commentId);
  return error ? failure(error) : { ok: true, data: null };
}

/** Who viewed your story, newest first, with a heart for those who liked it. */
export async function loadStoryViewers(storyId: string): Promise<ServiceResult<StoryViewer[]>> {
  const s = await session();
  if (!s) return signedOut;
  const { data, error } = await s.supabase.rpc("story_viewers", { p_story: storyId });
  if (error) return failure(error);
  return {
    ok: true,
    data: (data ?? []).map((v) => ({
      userId: v.user_id,
      name: v.name,
      avatar: v.avatar_url,
      viewedAt: v.viewed_at,
      liked: v.liked,
    })),
  };
}

export async function setStoryMute(userId: string, muted: boolean): Promise<ServiceResult<null>> {
  const s = await session();
  if (!s) return signedOut;
  const table = s.supabase.from("story_mutes");
  const { error } = muted
    ? await table.insert({ muted_id: userId })
    : await table.delete().eq("user_id", s.userId).eq("muted_id", userId);
  return error && !/duplicate key/.test(error.message) ? failure(error) : { ok: true, data: null };
}
