import { describe, expect, it } from "vitest";
import { activityRowSchema, activityText } from "../src/activity";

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
