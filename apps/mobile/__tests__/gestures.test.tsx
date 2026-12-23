/** Meta-style browsing: stories run on to the next person, the feed loads older posts, tabs reselect. */
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { StoryViewerModal } from "../src/components/sodia/StoryViewerModal";
import { useStoriesStore } from "../src/store/storiesStore";
import { GUEST_PROFILE, useEcosystemStore } from "../src/store/ecosystemStore";
import { FEED_LIMIT, loadFeed } from "../src/services/feedService";
import { useTabReselect } from "../src/store/tabReselectStore";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const inAnHour = new Date(Date.now() + 3_600_000).toISOString();
const story = (id: string, userId: string, name: string, caption: string) => ({
  id,
  userId,
  name,
  avatar: "",
  mediaUrl: "https://example.test/s.jpg",
  caption,
  createdAt: new Date().toISOString(),
  expiresAt: inAnHour,
});

beforeEach(() => {
  backend.userId = "user-1";
  useEcosystemStore.setState({ isGuest: false, profile: { ...GUEST_PROFILE, id: "user-1" } });
});

it("stories move on to the next person's stories instead of closing", () => {
  useStoriesStore.setState({
    stories: [story("a1", "user-2", "Ana Cruz", "Sunrise run"), story("b1", "user-3", "Ben Reyes", "Leg day")],
  });
  const onClose = jest.fn();
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <StoryViewerModal visible initialStoryId="a1" onClose={onClose} />
    </SafeAreaProvider>,
  );
  expect(screen.getByText("Sunrise run")).toBeTruthy();
  fireEvent.press(screen.getByLabelText("Next story"));
  expect(screen.getByText("Leg day")).toBeTruthy();
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.press(screen.getByLabelText("Next story"));
  expect(onClose).toHaveBeenCalled();
});

it("the feed loads posts older than the last one it has", async () => {
  const at = (n: number) => new Date(Date.UTC(2026, 11, 1) + n * 60_000).toISOString();
  backend.tables = {
    sodia_posts: Array.from({ length: FEED_LIMIT + 5 }, (_, n) => ({ id: `p${n}`, content: "x", created_at: at(n) })),
    follows: [],
    sodia_post_likes: [],
  };
  const first = await loadFeed();
  expect(first.ok && first.data.posts.length).toBe(FEED_LIMIT);
  const older = await loadFeed(at(5));
  expect(older.ok && older.data.posts.map((p) => p.id).sort()).toEqual(["p0", "p1", "p2", "p3", "p4"]);
});

it("tapping the open tab again is counted, so its screen can go back to the top", () => {
  act(() => useTabReselect.getState().reselect("sodia"));
  expect(useTabReselect.getState().counts.sodia).toBe(1);
});
