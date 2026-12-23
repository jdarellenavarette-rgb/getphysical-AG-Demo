import * as Crypto from "expo-crypto";
import { EXPLICIT_COLUMNS, type Json, type SodiaPostRow } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

/** Members' posts, likes, comments and follows, in their account. */

/** Posts per page of the feed; older ones load as the member scrolls. */
export const FEED_LIMIT = 50;
const BUCKET = "post-media";
const signedOut = { ok: false, reason: "signed_out", message: "Sign in to share and react to posts." } as const;

export interface FeedSnapshot {
  posts: SodiaPostRow[];
  likedPostIds: Record<string, boolean>;
  followedUserIds: Record<string, boolean>;
}

export interface PostComment {
  id: string;
  userId: string;
  author: string;
  avatar: string;
  text: string;
  createdAt: string;
}

export interface NewPost {
  content: string;
  facilityTag: Json | null;
  stamp: { [key: string]: Json | undefined } | null;
  /** A photo or video on this phone, uploaded before the post is saved. */
  media: { uri: string; kind: "photo" | "video" } | null;
}

async function session() {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  return supabase && userId ? { supabase, userId } : null;
}

const limited = (error: { message: string; code?: string }, what: string): ServiceResult<never> =>
  /RATE_LIMITED/.test(error.message)
    ? { ok: false, reason: "error", message: `You've ${what} a lot in the last hour. Try again later.` }
    : failure(error);

/** The newest posts the member may see (or those older than `before`), their likes, and follows. */
export async function loadFeed(before?: string): Promise<ServiceResult<FeedSnapshot>> {
  const s = await session();
  if (!s) return signedOut;
  const query = s.supabase.from("sodia_posts").select(EXPLICIT_COLUMNS.SODIA_POSTS);
  const [posts, follows] = await Promise.all([
    (before ? query.lt("created_at", before) : query).order("created_at", { ascending: false }).limit(FEED_LIMIT),
    s.supabase.from("follows").select("followee_id").eq("follower_id", s.userId).limit(1000),
  ]);
  if (posts.error) return failure(posts.error);
  if (follows.error) return failure(follows.error);
  const ids = posts.data.map((p) => p.id);
  const likes =
    ids.length > 0
      ? await s.supabase.from("sodia_post_likes").select("post_id").eq("user_id", s.userId).in("post_id", ids)
      : { data: [] as { post_id: string }[], error: null };
  if (likes.error) return failure(likes.error);
  return {
    ok: true,
    data: {
      posts: posts.data,
      likedPostIds: Object.fromEntries(likes.data.map((l) => [l.post_id, true])),
      followedUserIds: Object.fromEntries(follows.data.map((f) => [f.followee_id, true])),
    },
  };
}

/** Uploads a photo or video to the member's own folder and returns its public address. */
export async function upload(userId: string, media: NonNullable<NewPost["media"]>): Promise<string> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("offline");
  const response = await fetch(media.uri);
  const blob = await response.blob();
  const type = blob.type || (media.kind === "video" ? "video/mp4" : "image/jpeg");
  const extension = type.split("/")[1]?.replace("quicktime", "mov") ?? "jpg";
  const path = `${userId}/${Crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, await blob.arrayBuffer(), { contentType: type });
  if (error) throw new Error(error.message);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/**
 * Removes a file this member uploaded, by its public address: after a post or story that failed to
 * save, or one they deleted. The bucket is public, so a file left behind stays viewable by anyone who
 * has its address. Best effort: a file that can't be removed now is not retried.
 */
export async function removeUpload(publicUrl: string | null | undefined): Promise<boolean> {
  const supabase = getSupabase();
  const marker = `/object/public/${BUCKET}/`;
  const at = publicUrl?.indexOf(marker) ?? -1;
  if (!supabase || !publicUrl || at < 0) return false;
  const path = decodeURIComponent(publicUrl.slice(at + marker.length).split("?")[0] ?? "");
  if (!path) return false;
  return supabase.storage
    .from(BUCKET)
    .remove([path])
    .then(
      ({ error }) => !error,
      () => false,
    );
}

export async function createPost(post: NewPost): Promise<ServiceResult<SodiaPostRow>> {
  const s = await session();
  if (!s) return signedOut;
  let mediaUrl: string | null = null;
  let stamp = post.stamp;
  if (post.media) {
    try {
      mediaUrl = await upload(s.userId, post.media);
    } catch {
      return {
        ok: false,
        reason: "offline",
        message: "The photo or video couldn't be uploaded. Check your connection and retry.",
      };
    }
    if (stamp && post.media.kind === "video") stamp = { ...stamp, videoUrl: mediaUrl };
  }
  const { data, error } = await s.supabase
    .from("sodia_posts")
    .insert({ content: post.content, facility_tag: post.facilityTag, stamp, media_url: mediaUrl })
    .select(EXPLICIT_COLUMNS.SODIA_POSTS)
    .single();
  if (error) {
    await removeUpload(mediaUrl);
    return limited(error, "posted");
  }
  return { ok: true, data };
}

/** Deletes the post, then its photo or video. */
export async function deletePost(postId: string, mediaUrl?: string | null): Promise<ServiceResult<null>> {
  const s = await session();
  if (!s) return signedOut;
  const { error } = await s.supabase.from("sodia_posts").delete().eq("id", postId);
  if (error) return failure(error);
  await removeUpload(mediaUrl);
  return { ok: true, data: null };
}

/** One post by its id, if the member may see it (null when it was deleted or is hidden from them). */
export async function loadPost(postId: string): Promise<ServiceResult<SodiaPostRow | null>> {
  const s = await session();
  if (!s) return signedOut;
  const { data, error } = await s.supabase
    .from("sodia_posts")
    .select(EXPLICIT_COLUMNS.SODIA_POSTS)
    .eq("id", postId)
    .maybeSingle();
  if (error) return failure(error);
  return { ok: true, data: data ?? null };
}

/** Changes the words of the member's own post (the database lets only its author do so). */
export async function editPost(postId: string, content: string): Promise<ServiceResult<null>> {
  const s = await session();
  if (!s) return signedOut;
  const { data, error } = await s.supabase
    .from("sodia_posts")
    .update({ content })
    .eq("id", postId)
    .eq("user_id", s.userId)
    .select("id");
  if (error) return failure(error);
  if (!data?.length) return { ok: false, reason: "forbidden", message: "Only the person who posted it can edit it." };
  return { ok: true, data: null };
}

export async function setLike(postId: string, liked: boolean): Promise<ServiceResult<null>> {
  const s = await session();
  if (!s) return signedOut;
  const { error } = liked
    ? await s.supabase.from("sodia_post_likes").insert({ post_id: postId })
    : await s.supabase.from("sodia_post_likes").delete().eq("post_id", postId).eq("user_id", s.userId);
  // Liked twice (a reply lost on the way): it is liked.
  if (!error || error.code === "23505") return { ok: true, data: null };
  return limited(error, "liked posts");
}

export async function setFollow(userId: string, following: boolean): Promise<ServiceResult<null>> {
  const s = await session();
  if (!s) return signedOut;
  if (!following) {
    const { error } = await s.supabase.from("follows").delete().eq("follower_id", s.userId).eq("followee_id", userId);
    return error ? failure(error) : { ok: true, data: null };
  }
  // A private profile gets a request; a public one is followed at once.
  const { data: target } = await s.supabase.from("profiles").select("is_private").eq("id", userId).maybeSingle();
  const { error } = await s.supabase
    .from("follows")
    .insert({ follower_id: s.userId, followee_id: userId, status: target?.is_private ? "PENDING" : "ACCEPTED" });
  if (!error || error.code === "23505") return { ok: true, data: null };
  return limited(error, "followed people");
}

export async function loadComments(postId: string): Promise<ServiceResult<PostComment[]>> {
  const s = await session();
  if (!s) return signedOut;
  const { data, error } = await s.supabase
    .from("sodia_post_comments")
    .select("id, user_id, body, created_at, profiles(name, username, avatar_url)")
    .eq("post_id", postId)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) return failure(error);
  return {
    ok: true,
    data: data.map((row) => ({
      id: row.id,
      userId: row.user_id,
      author: row.profiles?.name || row.profiles?.username || "Athlete",
      avatar: row.profiles?.avatar_url ?? "",
      text: row.body,
      createdAt: row.created_at ?? new Date().toISOString(),
    })),
  };
}

export async function addComment(
  postId: string,
  body: string,
): Promise<ServiceResult<{ id: string; createdAt: string }>> {
  const s = await session();
  if (!s) return signedOut;
  const { data, error } = await s.supabase
    .from("sodia_post_comments")
    .insert({ post_id: postId, body })
    .select("id, created_at")
    .single();
  if (error) return limited(error, "commented");
  return { ok: true, data: { id: data.id, createdAt: data.created_at ?? new Date().toISOString() } };
}

export async function deleteComment(commentId: string): Promise<ServiceResult<null>> {
  const s = await session();
  if (!s) return signedOut;
  const { error } = await s.supabase.from("sodia_post_comments").delete().eq("id", commentId);
  return error ? failure(error) : { ok: true, data: null };
}
