import { z } from "zod";
import * as ImagePicker from "expo-image-picker";
import {
  friendRequestSchema,
  friendSchema,
  listedPersonSchema,
  type ListedPerson,
  profileSummarySchema,
  type Friend,
  type FriendRequest,
  type FriendshipState,
  type ProfileSummary,
} from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { removeUpload, upload } from "./feedService";
import { failure, type ServiceResult } from "./serviceResult";

const SIGNED_OUT = { ok: false, reason: "signed_out", message: "Sign in first." } as const;

async function client() {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  return supabase && userId ? { supabase, userId } : null;
}

/** Everything a profile's header shows: photos, details, counts and where we stand. */
export async function loadProfileSummary(userId: string): Promise<ServiceResult<ProfileSummary | null>> {
  const c = await client();
  if (!c) return SIGNED_OUT;
  const { data, error } = await c.supabase.rpc("profile_summary", { p_user: userId });
  if (error) return failure(error);
  const row = z.array(profileSummarySchema).safeParse(data ?? []);
  return row.success
    ? { ok: true, data: row.data[0] ?? null }
    : { ok: false, reason: "error", message: "Please retry." };
}

export type ProfileImage = "avatar" | "cover";

/**
 * Picks a photo from the library (square for a profile photo, wide for a cover), uploads it to the
 * member's own folder and puts it on their profile. Resolves to the new address, null if cancelled.
 */
export async function changeProfileImage(
  kind: ProfileImage,
  previous: string | null,
): Promise<ServiceResult<string | null>> {
  const c = await client();
  if (!c) return SIGNED_OUT;
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    return { ok: false, reason: "forbidden", message: "Allow access to your photos in Settings to choose one." };
  }
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: kind === "avatar" ? [1, 1] : [3, 1],
    quality: 0.8,
  });
  const asset = picked.canceled ? null : picked.assets[0];
  if (!asset) return { ok: true, data: null };
  let url: string;
  try {
    url = await upload(c.userId, { uri: asset.uri, kind: "photo" });
  } catch {
    return {
      ok: false,
      reason: "offline",
      message: "The photo couldn't be uploaded. Check your connection and retry.",
    };
  }
  const column = kind === "avatar" ? { avatar_url: url } : { cover_url: url };
  const { error } = await c.supabase.from("profiles").update(column).eq("id", c.userId);
  if (error) {
    void removeUpload(url);
    return failure(error);
  }
  void removeUpload(previous);
  return { ok: true, data: url };
}

/** Takes the profile or cover photo off. */
export async function removeProfileImage(kind: ProfileImage, previous: string | null): Promise<ServiceResult<null>> {
  const c = await client();
  if (!c) return SIGNED_OUT;
  const column = kind === "avatar" ? { avatar_url: null } : { cover_url: null };
  const { error } = await c.supabase.from("profiles").update(column).eq("id", c.userId);
  if (error) return failure(error);
  void removeUpload(previous);
  return { ok: true, data: null };
}

export type FriendAction = "add" | "confirm" | "delete" | "cancel" | "unfriend";

/** Ask, confirm, delete a request, take one back, or unfriend. Resolves to where we stand afterwards. */
export async function friendAction(userId: string, action: FriendAction): Promise<ServiceResult<FriendshipState>> {
  const c = await client();
  if (!c) return SIGNED_OUT;
  const call =
    action === "add"
      ? c.supabase.rpc("send_friend_request", { p_user: userId })
      : action === "confirm" || action === "delete"
        ? c.supabase.rpc("respond_friend_request", { p_user: userId, p_accept: action === "confirm" })
        : c.supabase.rpc("remove_friend", { p_user: userId }).then((r) => ({ ...r, data: "NONE" }));
  const { data, error } = await call;
  if (!error) return { ok: true, data: (data ?? "NONE") as FriendshipState };
  if (/RATE_LIMITED/.test(error.message)) {
    return { ok: false, reason: "error", message: "You've sent a lot of friend requests. Try again later." };
  }
  if (/NO_REQUEST|USER_NOT_FOUND/.test(error.message)) {
    return { ok: false, reason: "error", message: "That request is no longer there." };
  }
  return failure(error);
}

export async function loadFriends(userId: string): Promise<ServiceResult<Friend[]>> {
  const c = await client();
  if (!c) return SIGNED_OUT;
  const { data, error } = await c.supabase.rpc("friends_of", { p_user: userId });
  if (error) return failure(error);
  const rows = z.array(friendSchema).safeParse(data ?? []);
  return rows.success ? { ok: true, data: rows.data } : { ok: false, reason: "error", message: "Please retry." };
}

export async function loadFriendRequests(): Promise<ServiceResult<FriendRequest[]>> {
  const c = await client();
  if (!c) return SIGNED_OUT;
  const { data, error } = await c.supabase.rpc("my_friend_requests");
  if (error) return failure(error);
  const rows = z.array(friendRequestSchema).safeParse(data ?? []);
  return rows.success ? { ok: true, data: rows.data } : { ok: false, reason: "error", message: "Please retry." };
}

export type PeopleList = "likers" | "followers" | "following";

/** Who liked a post (id is the post), or someone's followers or the people they follow (id is them). */
export async function loadPeopleList(list: PeopleList, id: string): Promise<ServiceResult<ListedPerson[]>> {
  const c = await client();
  if (!c) return SIGNED_OUT;
  const { data, error } =
    list === "likers"
      ? await c.supabase.rpc("post_likers", { p_post: id })
      : await c.supabase.rpc(list === "followers" ? "followers_of" : "following_of", { p_user: id });
  if (error) return failure(error);
  const rows = z.array(listedPersonSchema).safeParse(data ?? []);
  return rows.success ? { ok: true, data: rows.data } : { ok: false, reason: "error", message: "Please retry." };
}

/** The person with this @username, for opening a mention; null when there is none. */
export async function findByUsername(
  handle: string,
): Promise<ServiceResult<{ id: string; name: string; avatar_url: string | null } | null>> {
  const c = await client();
  if (!c) return SIGNED_OUT;
  const { data, error } = await c.supabase
    .from("profiles")
    .select("id, name, avatar_url")
    .eq("username", handle.replace(/^@/, ""))
    .maybeSingle();
  if (error) return failure(error);
  return { ok: true, data: data ?? null };
}
