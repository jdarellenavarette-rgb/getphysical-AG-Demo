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

/** Likes, comment likes and follows that come together show as one entry, as in Meta's apps. */
const GROUPED_KINDS: readonly ActivityKind[] = ["LIKE", "COMMENT_LIKE", "FOLLOW"];

/** One entry of the Activity list: the newest row, and the other people who did the same. */
export interface ActivityGroup {
  row: ActivityRow;
  /** The other people, newest first, each once. */
  others: ActivityRow[];
  /** Any row in the group not yet seen. */
  unread: boolean;
  /** Every row the group stands for. */
  ids: string[];
}

/** Groups likes of the same post and new followers into one entry each, newest first; the rest stay as they are. */
export function groupActivity(rows: readonly ActivityRow[]): ActivityGroup[] {
  const groups: ActivityGroup[] = [];
  const byKey = new Map<string, ActivityGroup>();
  for (const row of rows) {
    const key = GROUPED_KINDS.includes(row.kind) ? `${row.kind}:${row.post_id ?? ""}` : null;
    const group = key ? byKey.get(key) : undefined;
    if (!group) {
      const created = { row, others: [], unread: row.read_at === null, ids: [row.id] };
      groups.push(created);
      if (key) byKey.set(key, created);
      continue;
    }
    group.ids.push(row.id);
    group.unread ||= row.read_at === null;
    const seen = row.actor_id === group.row.actor_id || group.others.some((o) => o.actor_id === row.actor_id);
    if (!seen) group.others.push(row);
  }
  return groups;
}

/** "Ana", "Ana and Ben", or "Ana and 3 others". */
export function groupNames(group: Pick<ActivityGroup, "row" | "others">): string {
  const [second] = group.others;
  if (!second) return group.row.actor_name;
  if (group.others.length === 1) return `${group.row.actor_name} and ${second.actor_name}`;
  return `${group.row.actor_name} and ${group.others.length} others`;
}
