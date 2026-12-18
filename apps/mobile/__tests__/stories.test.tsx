/** Stories are saved to the account, and the viewer plays one person's stories. */
import React from "react";
import { act, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { isStoryUp, useStoriesStore } from "../src/store/storiesStore";
import { cleanUpExpiredStories } from "../src/services/storyService";
import { GUEST_PROFILE, useEcosystemStore } from "../src/store/ecosystemStore";
import { StoryViewerModal } from "../src/components/sodia/StoryViewerModal";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const later = new Date(Date.now() + 3600_000).toISOString();
const story = (id: string, userId: string, name: string, caption: string) => ({
  id,
  user_id: userId,
  author_name: name,
  author_avatar: null,
  media_url: `https://project.supabase.co/storage/v1/object/public/post-media/${userId}/${id}.jpg`,
  caption,
  created_at: new Date().toISOString(),
  expires_at: later,
});

beforeEach(() => {
  backend.userId = "user-1";
  backend.failing = {};
  backend.uploads.length = 0;
  backend.tables = {
    sodia_stories: [story("s1", "user-2", "Ana Cruz", "Sunrise run"), story("s2", "user-2", "Ana Cruz", "Done!")],
  };
  useEcosystemStore.setState({ isGuest: false, profile: { ...GUEST_PROFILE, id: "user-1", first_name: "Lea" } });
  useStoriesStore.getState().reset();
  global.fetch = jest.fn(async () => ({
    blob: async () => ({ type: "image/jpeg", arrayBuffer: async () => new ArrayBuffer(8) }),
  })) as unknown as typeof fetch;
});

describe("stories", () => {
  it("are loaded from the account, and a new one is uploaded and saved", async () => {
    await act(() => useStoriesStore.getState().refresh());
    expect(useStoriesStore.getState().stories.map((s) => s.id)).toEqual(["s1", "s2"]);

    const shared = await act(() => useStoriesStore.getState().addStory("file:///me.jpg", "Leg day"));
    expect(shared).toBe(true);
    expect(backend.uploads[0]?.path).toMatch(/^user-1\//);
    expect(backend.tables.sodia_stories?.at(-1)).toEqual(
      expect.objectContaining({ caption: "Leg day", media_url: expect.stringContaining("/post-media/user-1/") }),
    );
    expect(useStoriesStore.getState().stories.at(-1)?.id).not.toMatch(/^local_/);
  });

  it("are taken back when they can't be shared", async () => {
    backend.failing["storage:post-media"] = "TypeError: Network request failed";
    const shared = await act(() => useStoriesStore.getState().addStory("file:///me.jpg", ""));
    expect(shared).toBe(false);
    expect(useStoriesStore.getState().stories).toEqual([]);
    expect(useStoriesStore.getState().lastError).toMatch(/wasn't shared/);
  });

  it("leave no photo behind when saving fails or the story is deleted", async () => {
    backend.failing.sodia_stories = "RATE_LIMITED";
    expect(await act(() => useStoriesStore.getState().addStory("file:///me.jpg", ""))).toBe(false);
    expect(backend.uploads).toEqual([]);

    backend.failing = {};
    await act(() => useStoriesStore.getState().addStory("file:///me.jpg", "Gone soon"));
    expect(backend.uploads).toHaveLength(1);
    const mine = useStoriesStore.getState().stories.at(-1)!;
    await act(() => useStoriesStore.getState().deleteStory(mine.id));
    expect(backend.uploads).toEqual([]);
  });

  it("leave no photo behind once they expire", async () => {
    backend.uploads.push({ bucket: "post-media", path: "user-1/old.jpg" });
    backend.rpc.my_expired_stories = () => ({
      data: [
        { id: "old", media_url: "https://project.supabase.co/storage/v1/object/public/post-media/user-1/old.jpg" },
      ],
      error: null,
    });
    backend.rpc.forget_expired_stories = () => ({ data: 1, error: null });
    await cleanUpExpiredStories();
    expect(backend.uploads).toEqual([]);
    expect(backend.rpcCalls).toContainEqual({ name: "forget_expired_stories", args: { p_ids: ["old"] } });
  });

  it("are hidden once they expire, even if loaded earlier", async () => {
    await act(() => useStoriesStore.getState().refresh());
    const [first] = useStoriesStore.getState().stories;
    expect(isStoryUp(first!)).toBe(true);
    expect(isStoryUp(first!, Date.now() + 25 * 3600_000)).toBe(false);
  });

  it("play one person's stories, with a reply bar for someone else's", async () => {
    await act(() => useStoriesStore.getState().refresh());
    render(
      <SafeAreaProvider initialMetrics={METRICS}>
        <StoryViewerModal visible initialStoryId="s1" onClose={jest.fn()} />
      </SafeAreaProvider>,
    );
    expect(screen.getByText("Ana Cruz")).toBeTruthy();
    expect(screen.getByText("Sunrise run")).toBeTruthy();
    expect(screen.getByLabelText("Reply to story")).toBeTruthy();
    expect(screen.queryByLabelText("Delete story")).toBeNull();
  });
});
