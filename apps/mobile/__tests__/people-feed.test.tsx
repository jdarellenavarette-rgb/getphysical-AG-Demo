/** Members' posts, likes, comments and follows reach the account, and are undone when they can't. */
import { act } from "@testing-library/react-native";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { useFeedStore } from "../src/store/feedStore";
import { useCommentsStore } from "../src/store/commentsStore";
import { GUEST_PROFILE, useEcosystemStore } from "../src/store/ecosystemStore";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const POST = {
  id: "p1",
  user_id: "user-2",
  author_name: "Ana Cruz",
  author_avatar: null,
  author_role: "individual",
  content: "Morning 10K",
  media_url: null,
  likes_count: 3,
  comments_count: 1,
  facility_tag: null,
  stamp: null,
  created_at: "2026-12-17T00:00:00Z",
};

beforeEach(() => {
  backend.userId = "user-1";
  backend.failing = {};
  backend.uploads.length = 0;
  backend.tables = {
    sodia_posts: [{ ...POST }],
    sodia_post_likes: [{ post_id: "p1", user_id: "user-1" }],
    sodia_post_comments: [],
    follows: [{ follower_id: "user-1", followee_id: "user-2", status: "ACCEPTED" }],
    profiles: [{ id: "user-3", is_private: true }],
  };
  useEcosystemStore.setState({ profile: { ...GUEST_PROFILE, id: "user-1", first_name: "Lea", last_name: "Santos" } });
  useFeedStore.getState().resetFeed();
});

describe("the people feed", () => {
  it("loads posts with what the member liked and follows", async () => {
    await act(() => useFeedStore.getState().refresh());
    const state = useFeedStore.getState();
    expect(state.posts.map((p) => p.id)).toEqual(["p1"]);
    expect(state.likedPostIds).toEqual({ p1: true });
    expect(state.followedUserIds).toEqual({ "user-2": true });
    expect(state.sync).toBe("live");
  });

  it("uploads a photo to the member's own folder, then saves the post", async () => {
    global.fetch = jest.fn(async () => ({
      blob: async () => ({ type: "image/jpeg", arrayBuffer: async () => new ArrayBuffer(8) }),
    })) as unknown as typeof fetch;
    const shared = await act(() =>
      useFeedStore.getState().addPost("New PR!", undefined, undefined, { uri: "file:///photo.jpg", kind: "photo" }),
    );
    expect(shared).toBe(true);
    expect(backend.uploads[0]).toEqual(
      expect.objectContaining({ bucket: "post-media", path: expect.stringMatching(/^user-1\/.+\.jpeg$/) }),
    );
    const saved = backend.tables.sodia_posts?.at(-1);
    expect(saved).toEqual(
      expect.objectContaining({ content: "New PR!", media_url: expect.stringContaining("/post-media/user-1/") }),
    );
    // On screen, the saved post replaces the one on its way.
    expect(useFeedStore.getState().posts[0]?.id).not.toMatch(/^local_/);
  });

  it("takes a post back when it can't be shared, and says why", async () => {
    backend.failing.sodia_posts = "TypeError: Network request failed";
    const shared = await act(() => useFeedStore.getState().addPost("Offline post"));
    expect(shared).toBe(false);
    expect(useFeedStore.getState().posts).toEqual([]);
    expect(useFeedStore.getState().lastError).toMatch(/wasn't shared\. You're offline/);
  });

  it("saves an unlike and a comment, and asks a private person to follow", async () => {
    await act(() => useFeedStore.getState().refresh());
    act(() => useFeedStore.getState().toggleLike("p1"));
    await act(async () => {
      await useCommentsStore.getState().addComment("p1", "Strong pace!");
      useFeedStore.getState().toggleFollow("user-3");
    });
    await act(async () => undefined);
    expect(backend.tables.sodia_post_likes).toEqual([]);
    expect(useFeedStore.getState().posts[0]?.likes_count).toBe(2);
    expect(backend.tables.sodia_post_comments).toEqual([
      expect.objectContaining({ post_id: "p1", body: "Strong pace!" }),
    ]);
    expect(useCommentsStore.getState().commentsByPost.p1?.[0]?.id).not.toMatch(/^local_/);
    expect(useFeedStore.getState().posts[0]?.comments_count).toBe(2);
    expect(backend.tables.follows).toContainEqual(
      expect.objectContaining({ follower_id: "user-1", followee_id: "user-3", status: "PENDING" }),
    );
  });

  it("puts a like back when it fails", async () => {
    await act(() => useFeedStore.getState().refresh());
    backend.failing.sodia_post_likes = "TypeError: Network request failed";
    act(() => useFeedStore.getState().toggleLike("p1"));
    await act(async () => undefined);
    expect(useFeedStore.getState().likedPostIds.p1).toBe(true);
    expect(useFeedStore.getState().posts[0]?.likes_count).toBe(3);
  });
});
