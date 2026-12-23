import { z } from "zod";

/** Between me and someone: nothing, a request I sent, a request they sent, or friends. */
export const FRIENDSHIP_STATES = ["NONE", "OUTGOING", "INCOMING", "FRIENDS"] as const;
export type FriendshipState = (typeof FRIENDSHIP_STATES)[number];

/** Sports a person can show on their profile. */
export const PROFILE_SPORTS = [
  "Gym",
  "Running",
  "Cycling",
  "Swimming",
  "Pilates",
  "Yoga",
  "CrossFit",
  "Boxing",
  "Muay Thai",
  "Jiu-Jitsu",
  "Basketball",
  "Volleyball",
  "Badminton",
  "Pickleball",
  "Tennis",
  "Football",
  "Dance",
  "Hiking",
] as const;

/** One row of `profile_summary(...)`: everything a profile's header shows. */
export const profileSummarySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string().nullable(),
  avatar_url: z.string().nullable(),
  cover_url: z.string().nullable(),
  bio: z.string().nullable(),
  city: z.string().nullable(),
  website_url: z.string().nullable(),
  sports: z.array(z.string()).nullable(),
  is_private: z.boolean(),
  can_view: z.boolean(),
  friends: z.number().int(),
  followers: z.number().int(),
  following: z.number().int(),
  posts: z.number().int(),
  mutual_friends: z.number().int(),
  friendship: z.enum(FRIENDSHIP_STATES),
  follow_status: z.enum(["NONE", "PENDING", "ACCEPTED"]),
});
export type ProfileSummary = z.infer<typeof profileSummarySchema>;

/** One row of `friends_of(...)`. */
export const friendSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string().nullable(),
  avatar_url: z.string().nullable(),
  mutual: z.boolean(),
});
export type Friend = z.infer<typeof friendSchema>;

/** One row of `my_friend_requests()`. */
export const friendRequestSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string().nullable(),
  avatar_url: z.string().nullable(),
  requested_at: z.string(),
  mutual_count: z.number().int(),
});
export type FriendRequest = z.infer<typeof friendRequestSchema>;

/** "12 friends", "1 mutual friend": a count with its noun. */
export function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${count.toLocaleString("en-PH")} ${count === 1 ? singular : plural}`;
}

/** A website as shown on a profile: without the scheme or a trailing slash. */
export function displayLink(url: string): string {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

/** One person in a list opened from a post or profile: who liked, followers, following. */
export const listedPersonSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string().nullable(),
  avatar_url: z.string().nullable(),
  /** Whether I follow them; not given for who liked a post. */
  i_follow: z.boolean().optional(),
});
export type ListedPerson = z.infer<typeof listedPersonSchema>;
