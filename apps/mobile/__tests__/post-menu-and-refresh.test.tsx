/** The ⋯ menu on posts (edit, share, copy, follow, hide, report) and pull-to-refresh. */
import React from "react";
import { ScrollView, Text } from "react-native";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { SodiaPostCard } from "../src/components/sodia/SodiaPostCard";
import { Refreshable } from "../src/components/common/Refreshable";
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
const post = (id: string, userId: string) => ({
  id,
  user_id: userId,
  author_name: userId === "user-1" ? "Lea Santos" : "Ana Cruz",
  author_avatar: null,
  author_role: "individual",
  content: "Morning 10K",
  media_url: null,
  likes_count: 0,
  comments_count: 0,
  facility_tag: null,
  stamp: null,
  created_at: "2026-12-17T00:00:00Z",
});
const card = (p: ReturnType<typeof post>, isOwn: boolean) =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SodiaPostCard
        post={p}
        isLiked={false}
        isOwn={isOwn}
        isChallengeJoined={false}
        commentCount={0}
        onToggleLike={jest.fn()}
        onToggleChallenge={jest.fn()}
        onDelete={jest.fn()}
      />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  backend.userId = "user-1";
  backend.failing = {};
  backend.tables = { sodia_posts: [post("mine", "user-1"), post("theirs", "user-2")], follows: [] };
  useEcosystemStore.setState({ isGuest: false, profile: { ...GUEST_PROFILE, id: "user-1" } });
  useFeedStore.getState().resetFeed();
  useFeedStore.setState({ posts: [post("mine", "user-1"), post("theirs", "user-2")] });
});

it("your own post can be edited, shared, copied or deleted", async () => {
  card(post("mine", "user-1"), true);
  fireEvent.press(screen.getByLabelText("Post options"));
  for (const label of ["Edit caption", "Share", "Copy text", "Delete post"])
    expect(screen.getByText(label)).toBeTruthy();
  fireEvent.press(screen.getByText("Edit caption"));
  fireEvent.changeText(await screen.findByLabelText("Caption"), "Morning 12K, new best");
  await act(async () => fireEvent.press(screen.getByText("Done")));
  expect(backend.tables.sodia_posts?.find((p) => p.id === "mine")?.content).toBe("Morning 12K, new best");
  expect(useFeedStore.getState().posts.find((p) => p.id === "mine")?.content).toBe("Morning 12K, new best");
});

it("someone else's post offers follow, hide, report and block, and hiding takes it out of the feed", () => {
  card(post("theirs", "user-2"), false);
  fireEvent.press(screen.getByLabelText("Post options"));
  for (const label of ["Share", "Copy text", "Follow Ana Cruz", "Hide post", "Report post", "Block Ana Cruz"])
    expect(screen.getByText(label)).toBeTruthy();
  expect(screen.queryByText("Edit caption")).toBeNull();
  fireEvent.press(screen.getByText("Hide post"));
  expect(useFeedStore.getState().hiddenPostIds).toEqual({ theirs: true });
});

it("pulling down refreshes, with the system spinner on a phone", async () => {
  const onRefresh = jest.fn(async () => undefined);
  render(
    <Refreshable onRefresh={onRefresh}>
      <ScrollView testID="list">
        <Text>Row</Text>
      </ScrollView>
    </Refreshable>,
  );
  const control = screen.getByTestId("list").props.refreshControl as React.ReactElement<{ onRefresh: () => void }>;
  act(() => control.props.onRefresh());
  await waitFor(() => expect(onRefresh).toHaveBeenCalledTimes(1));
  // Let the spinner finish (it stays at least 0.6s) before the test ends.
  await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
});
