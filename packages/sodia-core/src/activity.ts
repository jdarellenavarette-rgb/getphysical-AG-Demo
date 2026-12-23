import { z } from "zod";

/** What happened, for one entry of the Activity list. */
export const ACTIVITY_KINDS = [
  "LIKE",
  "COMMENT",
  "FOLLOW",
  "FOLLOW_REQUEST",
  "FOLLOW_ACCEPTED",
  "COACH_INVITE",
  "FRIEND_REQUEST",
  "FRIEND_ACCEPTED",
  "COMMENT_REPLY",
  "COMMENT_LIKE",
  "MENTION",
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

/** One row of `my_notifications()`. */
export const activityRowSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(ACTIVITY_KINDS),
  actor_id: z.string().uuid(),
  actor_name: z.string(),
  actor_avatar: z.string().nullable(),
  post_id: z.string().uuid().nullable(),
  post_media: z.string().nullable(),
  excerpt: z.string().nullable(),
  created_at: z.string(),
  read_at: z.string().nullable(),
  request_open: z.boolean(),
});
export type ActivityRow = z.infer<typeof activityRowSchema>;

/** The sentence after the person's name. */
export function activityText(row: Pick<ActivityRow, "kind" | "excerpt"> & { request_open?: boolean }): string {
  switch (row.kind) {
    case "LIKE":
      return "liked your post.";
    case "COMMENT":
      return row.excerpt ? `commented: ${row.excerpt}` : "commented on your post.";
    case "FOLLOW":
      return "started following you.";
    case "FOLLOW_REQUEST":
      return "asked to follow you.";
    case "FOLLOW_ACCEPTED":
      return "accepted your follow request.";
    case "COACH_INVITE":
      return "invited you to train with them.";
    case "FRIEND_REQUEST":
      return row.request_open === false ? "is now your friend." : "sent you a friend request.";
    case "FRIEND_ACCEPTED":
      return "accepted your friend request.";
    case "COMMENT_REPLY":
      return row.excerpt ? `replied: ${row.excerpt}` : "replied to your comment.";
    case "COMMENT_LIKE":
      return "liked your comment.";
    case "MENTION":
      return row.excerpt ? `mentioned you: ${row.excerpt}` : "mentioned you.";
  }
}
