/** Profiles show the person's own posts in an Instagram-style grid; a tile opens the whole post. */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { AthleteProfileModal } from "../src/components/profile/AthleteProfileModal";
import { athleteProfileFromPost } from "../src/lib/athleteProfile";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const ANA = "00000000-0000-4000-8000-0000000000a1";
const post = (id: string, extra: Record<string, unknown>) => ({
  id,
  user_id: ANA,
  author_name: "Ana Cruz",
  author_avatar: null,
  author_role: "ATHLETE",
  content: `Post ${id}`,
  media_url: null,
  media_urls: null,
  likes_count: 0,
  comments_count: 0,
  comments_off: false,
  facility_tag: null,
  stamp: null,
  created_at: `2026-12-2${id}T10:00:00Z`,
  ...extra,
});
const summary = (canView: boolean) => ({
  id: ANA,
  name: "Ana Cruz",
  username: "ana.lifts",
  avatar_url: null,
  cover_url: null,
  bio: null,
  city: null,
  website_url: null,
  sports: null,
  is_private: !canView,
  can_view: canView,
  friends: 3,
  followers: 10,
  following: 4,
  posts: 3,
  mutual_friends: 1,
  friendship: "NONE",
  follow_status: "NONE",
});

const open = () =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AthleteProfileModal visible athlete={athleteProfileFromPost(ANA, "Ana Cruz")} onClose={jest.fn()} />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  backend.userId = "00000000-0000-4000-8000-0000000000ee";
  backend.rpc = { profile_summary: () => ({ data: [summary(true)], error: null }) };
  backend.tables = {
    sodia_posts: [
      post("1", { media_url: "https://x/1.jpg" }),
      post("2", { media_url: "https://x/2a.jpg", media_urls: ["https://x/2a.jpg", "https://x/2b.jpg"] }),
      post("3", { media_url: "https://x/3.jpg", stamp: { type: "reel", videoUrl: "https://x/3.mp4" } }),
      post("4", { content: "Just words" }),
      post("5", { stamp: { type: "lift", title: "Deadlift top set", primaryMetric: "180 kg × 3", isPR: true } }),
    ],
  };
});

it("shows their photo and video posts, with album and video badges, and their real username", async () => {
  open();
  await waitFor(() => expect(screen.getByLabelText("Photo: Post 1")).toBeTruthy());
  expect(screen.getByLabelText("Album: Post 2")).toBeTruthy();
  expect(screen.getByLabelText("Video: Post 3")).toBeTruthy();
  // A post with only words isn't a grid tile.
  expect(screen.queryByLabelText(/Just words/)).toBeNull();
  expect(screen.getByText("@ana.lifts")).toBeTruthy();
  expect(screen.queryByText(/@ana\.cruz/)).toBeNull();
});

it("tapping a tile opens the whole post", async () => {
  open();
  await waitFor(() => expect(screen.getByLabelText("Photo: Post 1")).toBeTruthy());
  fireEvent.press(screen.getByLabelText("Photo: Post 1"));
  await waitFor(() => expect(screen.getAllByText("Post 1").length).toBeGreaterThan(0));
});

it("their personal bests come from the lifts they shared that beat their best", async () => {
  open();
  fireEvent.press(screen.getByLabelText("Personal bests"));
  await waitFor(() => expect(screen.getByText("180 kg × 3")).toBeTruthy());
  expect(screen.getByText("DEADLIFT TOP SET")).toBeTruthy();
});

it("a private profile shows no grid and no personal bests", async () => {
  backend.rpc = { profile_summary: () => ({ data: [summary(false)], error: null }) };
  open();
  await waitFor(() => expect(screen.getByText(/This profile is private/)).toBeTruthy());
  expect(screen.queryByLabelText("Photo: Post 1")).toBeNull();
  fireEvent.press(screen.getByLabelText("Personal bests"));
  expect(screen.queryByText("180 kg × 3")).toBeNull();
});
