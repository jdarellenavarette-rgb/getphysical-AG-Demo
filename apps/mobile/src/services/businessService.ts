import { z } from "zod";
import {
  businessFeedRowSchema,
  businessPostSchema,
  businessProfileSchema,
  type BusinessFeedRow,
  type BusinessPost,
  type BusinessProfile,
} from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { failure, type ServiceResult } from "./serviceResult";

const NOT_CONFIGURED = { ok: false, reason: "error", message: "This is unavailable in this build." } as const;
const SIGNED_OUT = { ok: false, reason: "signed_out", message: "Sign in to follow businesses." } as const;

/** Posts from the businesses the member follows or belongs to, newest first. */
export async function loadBusinessFeed(): Promise<ServiceResult<BusinessFeedRow[]>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  if (!(await getSessionUserId())) return SIGNED_OUT;
  const { data, error } = await supabase.rpc("business_feed", { p_limit: 30 });
  if (error) return failure(error);
  const parsed = z.array(businessFeedRowSchema).safeParse(data ?? []);
  return parsed.success
    ? { ok: true, data: parsed.data }
    : { ok: false, reason: "error", message: "We couldn't read the latest posts. Please retry." };
}

export interface BusinessPage {
  profile: BusinessProfile;
  /** The business's latest live posts. */
  posts: BusinessPost[];
}

/** A business's profile, whether the member follows it, and its latest posts. Readable signed in or out. */
export async function loadBusinessPage(facilityId: string): Promise<ServiceResult<BusinessPage>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  const [profile, posts] = await Promise.all([
    supabase.rpc("business_profile", { p_facility_id: facilityId }),
    supabase
      .from("business_posts")
      .select("id, body, publish_at")
      .eq("facility_id", facilityId)
      // Only live posts: staff can also read drafts and archived posts, which belong in the suite.
      .in("status", ["PUBLISHED", "SCHEDULED"])
      .lte("publish_at", new Date().toISOString())
      .order("publish_at", { ascending: false })
      .limit(3),
  ]);
  if (profile.error) return failure(profile.error);
  if (posts.error) return failure(posts.error);
  const parsedProfile = businessProfileSchema.safeParse(profile.data);
  const parsedPosts = z.array(businessPostSchema).safeParse(posts.data);
  if (!parsedProfile.success || !parsedPosts.success) {
    return { ok: false, reason: "error", message: "We couldn't read this business. Please retry." };
  }
  return { ok: true, data: { profile: parsedProfile.data, posts: parsedPosts.data } };
}

/** Follows or stops following a business. Its posts then appear in, or leave, the member's feed. */
export async function setFollowing(facilityId: string, follow: boolean): Promise<ServiceResult<null>> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  const userId = await getSessionUserId();
  if (!userId) return SIGNED_OUT;
  if (follow) {
    const { error } = await supabase.from("business_follows").insert({ facility_id: facilityId });
    // Already following (a second tap, or another device): the result is the same.
    if (error && error.code !== "23505") return failure(error);
    return { ok: true, data: null };
  }
  const { error } = await supabase
    .from("business_follows")
    .delete()
    .eq("facility_id", facilityId)
    .eq("user_id", userId);
  return error ? failure(error) : { ok: true, data: null };
}
