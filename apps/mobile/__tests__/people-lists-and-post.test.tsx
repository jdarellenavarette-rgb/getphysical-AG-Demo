/** Who liked, followers and following, a post opened on its own, and the hidden posts list. */
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { ProfileDetails } from "../src/components/profile/ProfileDetails";
import { PostModal } from "../src/components/sodia/PostModal";
import { HiddenPostsModal } from "../src/components/common/HiddenPostsModal";
import { useFeedStore } from "../src/store/feedStore";
import { GUEST_PROFILE, useEcosystemStore } from "../src/store/ecosystemStore";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement) => render(<SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>);
const ANA = "6f1c2a3e-7777-4c4c-9a9a-000000000001";
const BEN = "6f1c2a3e-7777-4c4c-9a9a-000000000002";
const POST = {
  id: "6f1c2a3e-7777-4c4c-9a9a-0000000000aa",
  user_id: BEN,
  author_name: "Ben Reyes",
  author_avatar: null,
  author_role: "individual",
  content: "Leg day done",
  media_url: null,
  likes_count: 2,
  comments_count: 1,
  facility_tag: null,
  stamp: null,
  created_at: "2026-12-20T00:00:00Z",
};

beforeEach(() => {
  backend.userId = "user-1";
  backend.rpcCalls.length = 0;
  backend.tables = { sodia_posts: [{ ...POST }] };
  backend.rpc = {
    followers_of: () => ({
      data: [{ id: ANA, name: "Ana Cruz", username: "ana", avatar_url: null, i_follow: true }],
      error: null,
    }),
    following_of: () => ({ data: [], error: null }),
    post_likers: () => ({
      data: [{ id: ANA, name: "Ana Cruz", username: "ana", avatar_url: null, liked_at: "2026-12-20T00:00:00Z" }],
      error: null,
    }),
  };
  useEcosystemStore.setState({ isGuest: false, profile: { ...GUEST_PROFILE, id: "user-1" } });
  useFeedStore.getState().resetFeed();
});

it("follower and following counts open the lists", async () => {
  wrap(
    <ProfileDetails
      summary={{ id: BEN, bio: null, city: null, website_url: null, sports: null, followers: 1, following: 0 }}
    />,
  );
  fireEvent.press(screen.getByText("1 follower"));
  expect(await screen.findByText("Ana Cruz")).toBeTruthy();
  expect(screen.getByText("Following")).toBeTruthy();
  expect(backend.rpcCalls).toContainEqual({ name: "followers_of", args: { p_user: BEN } });
});

it("a post opened from Activity shows on its own, and its likes open who liked", async () => {
  const onOpenComments = jest.fn();
  wrap(<PostModal postId={POST.id} onClose={jest.fn()} onOpenComments={onOpenComments} />);
  expect(await screen.findByText(/Leg day done/)).toBeTruthy();
  fireEvent.press(screen.getByText(/2 likes/));
  expect(await screen.findByText("Ana Cruz")).toBeTruthy();
  expect(backend.rpcCalls).toContainEqual({ name: "post_likers", args: { p_post: POST.id } });
});

it("a deleted post says so instead of showing nothing", async () => {
  backend.tables = { sodia_posts: [] };
  wrap(<PostModal postId={POST.id} onClose={jest.fn()} onOpenComments={jest.fn()} />);
  expect(await screen.findByText("This post is no longer available.")).toBeTruthy();
});

it("hidden posts are listed and can be unhidden", async () => {
  act(() => useFeedStore.getState().hidePost(POST.id));
  wrap(<HiddenPostsModal visible onClose={jest.fn()} />);
  expect(await screen.findByText("Leg day done")).toBeTruthy();
  fireEvent.press(screen.getByLabelText("Unhide Ben Reyes's post"));
  expect(useFeedStore.getState().hiddenPostIds).toEqual({});
  expect(await screen.findByText(/No hidden posts/)).toBeTruthy();
});
