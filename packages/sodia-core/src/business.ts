import { z } from "zod";

/** A business's public face in the member app: its profile, its posts, and the feed of followed businesses. */

const businessKindSchema = z.enum(["GYM", "STUDIO", "CLUB", "COACH", "ORGANIZER"]);

/** `business_profile(p_facility_id)`. */
export const businessProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  business_kind: businessKindSchema.nullable(),
  about: z.string().nullable(),
  logo_url: z.string().nullable(),
  followers: z.number().int().nonnegative(),
  is_following: z.boolean(),
  is_member: z.boolean(),
  live_posts: z.number().int().nonnegative(),
});
export type BusinessProfile = z.infer<typeof businessProfileSchema>;

/** A live post read from `business_posts` for one business. */
export const businessPostSchema = z.object({
  id: z.string().uuid(),
  body: z.string(),
  publish_at: z.string(),
});
export type BusinessPost = z.infer<typeof businessPostSchema>;

/** One row of `business_feed(p_limit, p_before)`: a post from a business the person follows or belongs to. */
export const businessFeedRowSchema = z.object({
  post_id: z.string().uuid(),
  facility_id: z.string(),
  business_name: z.string(),
  business_kind: businessKindSchema.nullable(),
  logo_url: z.string().nullable(),
  body: z.string(),
  published_at: z.string(),
  event_id: z.string().uuid().nullable(),
  event_title: z.string().nullable(),
  event_starts_at: z.string().nullable(),
  product_id: z.string().uuid().nullable(),
  product_name: z.string().nullable(),
  product_price_php: z.number().nullable(),
});
export type BusinessFeedRow = z.infer<typeof businessFeedRowSchema>;
