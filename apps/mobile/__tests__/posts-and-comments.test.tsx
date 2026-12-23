/** Replies and comment likes, comments off, saved posts, post links and posts with several photos. */
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { useCommentsStore } from "../src/store/commentsStore";
import { useFeedStore } from "../src/store/feedStore";
import { useSavedStore } from "../src/store/savedStore";
import { GUEST_PROFILE, useEcosystemStore } from "../src/store/ecosystemStore";
import { SodiaPostCard } from "../src/components/sodia/SodiaPostCard";
import { CommentsBottomSheet } from "../src/components/sodia/CommentsBottomSheet";
import { createPost } from "../src/services/feedService";
import { postLink } from "../src/lib/appLinks";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement) => render(<SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>);
const POST = {
  id: "p1",
  user_id: "user-1",
  author_name: "Lea Santos",
  author_avatar: null,
  author_role: "individual",
  content: "Morning 10K",
  media_url: null,
  media_urls: null,
  likes_count: 0,
  comments_count: 1,
  comments_off: false,
  facility_tag: null,
  stamp: null,
  created_at: "2026-12-20T00:00:00Z",
};
const COMMENT = {
  id: "c1",
  post_id: "p1",
  user_id: "user-2",
  body: "Nice one",
  created_at: "2026-12-20T01:00:00Z",
  parent_id: null,
};

beforeEach(() => {
  backend.userId = "user-1";
  backend.uploads.length = 0;
  backend.tables = {
    sodia_posts: [{ ...POST }],
    sodia_post_comments: [{ ...COMMENT }],
    sodia_comment_likes: [],
    saved_posts: [],
  };
  useEcosystemStore.setState({ isGuest: false, profile: { ...GUEST_PROFILE, id: "user-1", first_name: "Lea" } });
  useFeedStore.getState().resetFeed();
  useFeedStore.setState({ posts: [{ ...POST }] });
  useCommentsStore.getState().reset();
  useSavedStore.getState().reset();
});

it("a reply is saved under its comment, and a comment can be liked and unliked", async () => {
  await act(() => useCommentsStore.getState().loadComments("p1"));
  await act(() => useCommentsStore.getState().addComment("p1", "Thanks!", "c1"));
  expect(backend.tables.sodia_post_comments).toContainEqual(
    expect.objectContaining({ body: "Thanks!", parent_id: "c1" }),
  );
  act(() => useCommentsStore.getState().toggleCommentLike("p1", "c1"));
  await act(async () => undefined);
  expect(backend.tables.sodia_comment_likes).toEqual([expect.objectContaining({ comment_id: "c1" })]);
  expect(useCommentsStore.getState().commentsByPost.p1?.find((c) => c.id === "c1")?.likes).toBe(1);
  act(() => useCommentsStore.getState().toggleCommentLike("p1", "c1"));
  await act(async () => undefined);
  expect(backend.tables.sodia_comment_likes).toEqual([]);
});

it("the comments sheet threads replies and says when comments are off", async () => {
  backend.tables.sodia_post_comments?.push({
    ...COMMENT,
    id: "c2",
    user_id: "user-3",
    body: "Same here",
    parent_id: "c1",
  });
  useFeedStore.setState({ posts: [{ ...POST, comments_off: true }] });
  wrap(<CommentsBottomSheet visible postId="p1" onClose={jest.fn()} />);
  expect(await screen.findByText("Same here")).toBeTruthy();
  expect(screen.getAllByLabelText("Like comment")).toHaveLength(2);
  expect(screen.getByText("Comments are turned off for this post.")).toBeTruthy();
  expect(screen.queryByLabelText("Comment")).toBeNull();
});

it("your post's menu saves it, copies its link and turns comments off", async () => {
  wrap(
    <SodiaPostCard
      post={{ ...POST }}
      isLiked={false}
      isOwn
      isChallengeJoined={false}
      commentCount={1}
      onToggleLike={jest.fn()}
      onToggleChallenge={jest.fn()}
      onDelete={jest.fn()}
    />,
  );
  fireEvent.press(screen.getByLabelText("Post options"));
  expect(screen.getByText("Copy link")).toBeTruthy();
  fireEvent.press(screen.getByText("Save post"));
  await act(async () => undefined);
  expect(backend.tables.saved_posts).toEqual([expect.objectContaining({ post_id: "p1" })]);
  fireEvent.press(screen.getByLabelText("Post options"));
  expect(screen.getByText("Remove from saved")).toBeTruthy();
  await act(async () => fireEvent.press(screen.getByText("Turn off commenting")));
  expect(backend.tables.sodia_posts?.[0]?.comments_off).toBe(true);
  expect(postLink("p1")).toBe("https://app.getphysical.fitness/p/p1");
});

it("a post with several photos uploads each one and keeps them in order", async () => {
  global.fetch = jest.fn(async () => ({
    blob: async () => ({ type: "image/jpeg", arrayBuffer: async () => new ArrayBuffer(8) }),
  })) as unknown as typeof fetch;
  const result = await createPost({
    content: "Race day",
    facilityTag: null,
    stamp: null,
    media: { uri: "file:///1.jpg", kind: "photo" },
    morePhotos: ["file:///2.jpg", "file:///3.jpg"],
  });
  expect(result.ok).toBe(true);
  expect(backend.uploads).toHaveLength(3);
  const saved = backend.tables.sodia_posts?.find((p) => p.content === "Race day");
  expect((saved?.media_urls as string[]).length).toBe(3);
  expect((saved?.media_urls as string[])[0]).toBe(saved?.media_url);
});
