import { describe, expect, it } from "vitest";
import { activityRowSchema, activityText, groupActivity, groupNames, type ActivityRow } from "../src/activity";

describe("activity entries", () => {
  it("read a row from the database and say what happened", () => {
    const row = activityRowSchema.parse({
      id: "6f1c2a3e-1111-4c4c-9a9a-000000000001",
      kind: "COMMENT",
      actor_id: "6f1c2a3e-1111-4c4c-9a9a-000000000002",
      actor_name: "Ana",
      actor_avatar: null,
      post_id: "6f1c2a3e-1111-4c4c-9a9a-000000000003",
      post_media: null,
      excerpt: "Strong!",
      created_at: "2026-12-18T08:00:00Z",
      read_at: null,
      request_open: false,
    });
    expect(activityText(row)).toBe("commented: Strong!");
    expect(activityText({ kind: "FOLLOW_REQUEST", excerpt: null })).toBe("asked to follow you.");
  });

  it("refuse a kind the app does not know", () => {
    expect(activityRowSchema.safeParse({ kind: "POKE" }).success).toBe(false);
  });
});

describe("groupActivity", () => {
  const row = (
    id: string,
    kind: ActivityRow["kind"],
    actor: string,
    post: string | null,
    read = false,
  ): ActivityRow => ({
    id: `00000000-0000-4000-8000-${id.padStart(12, "0")}`,
    kind,
    actor_id: `10000000-0000-4000-8000-${actor.padStart(12, "0")}`,
    actor_name: `Person ${actor}`,
    actor_avatar: null,
    post_id: post ? `20000000-0000-4000-8000-${post.padStart(12, "0")}` : null,
    post_media: null,
    excerpt: null,
    created_at: "2026-12-23T00:00:00Z",
    read_at: read ? "2026-12-23T01:00:00Z" : null,
    request_open: false,
  });

  it("puts likes of one post, and new followers, into one entry each", () => {
    const groups = groupActivity([
      row("1", "LIKE", "1", "9"),
      row("2", "COMMENT", "2", "9"),
      row("3", "LIKE", "2", "9", true),
      row("4", "LIKE", "3", "8"),
      row("5", "FOLLOW", "4", null),
      row("6", "LIKE", "1", "9"),
      row("7", "FOLLOW", "5", null),
    ]);
    expect(groups.map((g) => g.row.kind)).toEqual(["LIKE", "COMMENT", "LIKE", "FOLLOW"]);
    expect(groups[0]?.ids).toHaveLength(3);
    expect(groups[0]?.others.map((o) => o.actor_name)).toEqual(["Person 2"]);
    expect(groups[0]?.unread).toBe(true);
    expect(groupNames(groups[0]!)).toBe("Person 1 and Person 2");
    expect(groupNames(groups[3]!)).toBe("Person 4 and Person 5");
  });

  it("says how many others when there are several", () => {
    const [group] = groupActivity(["1", "2", "3", "4"].map((a) => row(a, "LIKE", a, "9")));
    expect(groupNames(group!)).toBe("Person 1 and 3 others");
  });

  it("never groups comments, mentions or requests", () => {
    const groups = groupActivity([
      row("1", "COMMENT", "1", "9"),
      row("2", "COMMENT", "2", "9"),
      row("3", "MENTION", "3", "9"),
    ]);
    expect(groups).toHaveLength(3);
  });
});
