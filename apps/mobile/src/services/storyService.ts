import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";
import { removeUpload, upload } from "./feedService";

export type CaptionStyle = "BOTTOM" | "CENTER";

/** Stories: a photo with a short caption, shown for 24 hours to the people who may see the author's posts. */
export interface Story {
  id: string;
  userId: string;
  name: string;
  avatar: string;
  mediaUrl: string;
  caption: string;
  /** BOTTOM: a caption under the photo; CENTER: large text across it. */
  captionStyle: CaptionStyle;
  createdAt: string;
  /** When it stops being shown: 24 hours after it was shared. */
  expiresAt: string;
}

const COLUMNS = "id, user_id, author_name, author_avatar, media_url, caption, caption_style, created_at, expires_at";
const signedOut = { ok: false, reason: "signed_out", message: "Sign in to share and see stories." } as const;

type StoryRow = {
  id: string;
  user_id: string | null;
  author_name: string;
  author_avatar: string | null;
  media_url: string;
  caption: string | null;
  caption_style: string;
  created_at: string | null;
  expires_at: string | null;
};

const toStory = (row: StoryRow): Story => ({
  id: row.id,
  userId: row.user_id ?? "",
  name: row.author_name || "Athlete",
  avatar: row.author_avatar ?? "",
  mediaUrl: row.media_url,
  caption: row.caption ?? "",
  captionStyle: row.caption_style === "CENTER" ? "CENTER" : "BOTTOM",
  createdAt: row.created_at ?? new Date().toISOString(),
  // Every story is shown for 24 hours from when it was shared.
  expiresAt: row.expires_at ?? new Date(Date.parse(row.created_at ?? "") + 24 * 3600_000 || Date.now()).toISOString(),
});

/** Whether a story is still up. Stories loaded hours ago expire on the phone too. */
export const isStoryUp = (story: Story, now: number = Date.now()) => Date.parse(story.expiresAt) > now;

/** Stories still up (24 hours), oldest first; who may see each is decided by the database. */
export async function loadStories(): Promise<ServiceResult<Story[]>> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return signedOut;
  const { data, error } = await supabase
    .from("sodia_stories")
    .select(COLUMNS)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: true })
    .limit(300);
  if (error) return failure(error);
  return { ok: true, data: (data ?? []).map(toStory) };
}

/** Uploads the photo to the member's own folder, then shares the story. */
export async function createStory(
  mediaUri: string,
  caption: string,
  captionStyle: CaptionStyle = "BOTTOM",
): Promise<ServiceResult<Story>> {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  if (!supabase || !userId) return signedOut;
  let mediaUrl: string;
  try {
    mediaUrl = await upload(userId, { uri: mediaUri, kind: "photo" });
  } catch {
    return {
      ok: false,
      reason: "offline",
      message: "The photo couldn't be uploaded. Check your connection and retry.",
    };
  }
  const { data, error } = await supabase
    .from("sodia_stories")
    .insert({ media_url: mediaUrl, caption: caption.slice(0, 150) || null, caption_style: captionStyle })
    .select(COLUMNS)
    .single();
  if (error) {
    await removeUpload(mediaUrl);
    return /RATE_LIMITED/.test(error.message)
      ? { ok: false, reason: "error", message: "You've shared a lot of stories today. Try again tomorrow." }
      : failure(error);
  }
  return { ok: true, data: toStory(data) };
}

/** Deletes the story, then its photo. */
export async function deleteStory(storyId: string, mediaUrl?: string): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return signedOut;
  const { error } = await supabase.from("sodia_stories").delete().eq("id", storyId);
  if (error) return failure(error);
  await removeUpload(mediaUrl);
  return { ok: true, data: null };
}

/**
 * Removes the photos of the member's own stories that have expired, then the stories themselves.
 * Run once after sign-in; a photo that can't be removed now (offline) is tried again next time.
 */
export async function cleanUpExpiredStories(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return;
  const { data, error } = await supabase.rpc("my_expired_stories");
  if (error || !data || data.length === 0) return;
  const removed: string[] = [];
  for (const story of data) {
    if (await removeUpload(story.media_url)) removed.push(story.id);
  }
  if (removed.length > 0) await supabase.rpc("forget_expired_stories", { p_ids: removed });
}
