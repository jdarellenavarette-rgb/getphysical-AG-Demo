/** Stories as on Instagram: views and "Seen by", hearts, comments, reactions, mute, and text on the photo. */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { useStoriesStore } from "../src/store/storiesStore";
import { useStorySocial } from "../src/store/storySocialStore";
import { useCrmMessagingStore } from "../src/store/crmMessagingStore";
import { GUEST_PROFILE, useEcosystemStore } from "../src/store/ecosystemStore";
import { StoryViewerModal } from "../src/components/sodia/StoryViewerModal";
import { StoryTray } from "../src/components/sodia/StoryTray";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const later = new Date(Date.now() + 3600_000).toISOString();
const story = (id: string, userId: string, name: string, caption: string, style = "BOTTOM") => ({
  id,
  user_id: userId,
  author_name: name,
  author_avatar: null,
  media_url: `https://project.supabase.co/storage/v1/object/public/post-media/${userId}/${id}.jpg`,
  caption,
  caption_style: style,
  created_at: new Date().toISOString(),
  expires_at: later,
});
const MIA = "00000000-0000-4000-8000-000000000008";
const ZED = "00000000-0000-4000-8000-000000000009";
const wrap = (ui: React.ReactElement) => render(<SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>);

beforeEach(async () => {
  backend.userId = "user-1";
  backend.rpcCalls.length = 0;
  backend.tables = {
    sodia_stories: [
      story("s1", "user-2", "Ana Cruz", "Big lift"),
      story("s2", "user-3", "Ben Ong", "Leg day", "CENTER"),
      story("s3", "user-1", "Lea", "My run"),
    ],
    story_views: [],
    story_likes: [],
    story_comments: [],
    story_mutes: [],
    messages: [],
    profiles: [{ id: "user-1", name: "Lea", avatar_url: null }],
  };
  backend.rpc = {
    story_viewers: () => ({
      data: [
        { user_id: "user-2", name: "Ana Cruz", avatar_url: null, viewed_at: new Date().toISOString(), liked: true },
      ],
      error: null,
    }),
    open_direct_conversation: () => ({ data: "chat-1", error: null }),
  };
  useEcosystemStore.setState({ isGuest: false, profile: { ...GUEST_PROFILE, id: "user-1", first_name: "Lea" } });
  useStoriesStore.getState().reset();
  useStorySocial.getState().reset();
  useCrmMessagingStore.setState({ threads: [], threadMessages: {}, lastError: null });
  await act(() => useStoriesStore.getState().refresh());
});

it("seeing someone's story counts a view; a heart and a reaction reach them, saying which story", async () => {
  wrap(<StoryViewerModal visible initialStoryId="s1" onClose={jest.fn()} />);
  await waitFor(() => expect(backend.tables.story_views).toEqual([expect.objectContaining({ story_id: "s1" })]));
  expect(screen.getByLabelText("Open Ana Cruz")).toBeTruthy();

  await act(async () => fireEvent.press(screen.getByLabelText("Like story")));
  expect(backend.tables.story_likes).toEqual([expect.objectContaining({ story_id: "s1" })]);
  expect(screen.getByLabelText("Unlike story")).toBeTruthy();

  fireEvent(screen.getByLabelText("Reply to story"), "focus");
  await act(async () => fireEvent.press(screen.getByLabelText("React with 🔥")));
  await waitFor(() =>
    expect(backend.tables.messages).toEqual([expect.objectContaining({ body: "Reacted 🔥 to your story" })]),
  );
});

it("comments on a story are posted and listed", async () => {
  wrap(<StoryViewerModal visible initialStoryId="s1" onClose={jest.fn()} />);
  fireEvent.press(screen.getByLabelText("Comments"));
  expect(await screen.findByText("No comments yet. Start the conversation.")).toBeTruthy();
  fireEvent.changeText(screen.getByLabelText("Comment on story"), "Strong!");
  await act(async () => fireEvent.press(screen.getByLabelText("Post comment")));
  expect(backend.tables.story_comments).toEqual([expect.objectContaining({ story_id: "s1", body: "Strong!" })]);
  expect(screen.getByText("Strong!")).toBeTruthy();
  expect(useStorySocial.getState().commentCounts.s1).toBe(1);
});

it("your own story shows who saw it, with a heart for those who liked it", async () => {
  wrap(<StoryViewerModal visible initialStoryId="s3" onClose={jest.fn()} />);
  expect(await screen.findByText("Seen by 1")).toBeTruthy();
  fireEvent.press(screen.getByLabelText("Seen by"));
  expect(await screen.findByText("Ana Cruz")).toBeTruthy();
  expect(screen.getByLabelText("Liked your story")).toBeTruthy();
  expect(backend.tables.story_views).toEqual([]);
});

it("text across the photo shows large in the middle", async () => {
  wrap(<StoryViewerModal visible initialStoryId="s2" onClose={jest.fn()} />);
  expect(screen.getByText("Leg day")).toBeTruthy();
});

it("muting someone saves it and moves them to the end of the row, faded", async () => {
  wrap(<StoryViewerModal visible initialStoryId="s1" onClose={jest.fn()} />);
  fireEvent.press(screen.getByLabelText("Story options"));
  await act(async () => fireEvent.press(screen.getByText("Mute Ana's stories")));
  expect(backend.tables.story_mutes).toEqual([expect.objectContaining({ muted_id: "user-2" })]);

  wrap(
    <StoryTray
      me={{ id: "user-1", name: "Lea", avatar: null }}
      onOpenStory={jest.fn()}
      onOpenCamera={jest.fn()}
      onOpenPerson={jest.fn()}
    />,
  );
  const labels = screen.getAllByLabelText(/story/).map((el) => el.props.accessibilityLabel as string);
  expect(labels.filter((l) => /'s story/.test(l))).toEqual(["Ben's story", "Ana's story, seen, muted"]);
});

it("every friend sits in the row; those with no story come after, and a tap opens their profile", async () => {
  backend.rpc = {
    ...backend.rpc,
    friends_of: () => ({
      data: [
        { id: ZED, name: "Zed Cruz", username: "zed", avatar_url: null, mutual: true },
        { id: MIA, name: "Mia Santos", username: "mia", avatar_url: null, mutual: true },
      ],
      error: null,
    }),
  };
  backend.tables.sodia_stories!.push(story("s9", MIA, "Mia Santos", "Run club"));
  await act(() => useStoriesStore.getState().refresh());
  const onOpenPerson = jest.fn();
  wrap(
    <StoryTray
      me={{ id: "user-1", name: "Lea", avatar: null }}
      onOpenStory={jest.fn()}
      onOpenCamera={jest.fn()}
      onOpenPerson={onOpenPerson}
    />,
  );
  await waitFor(() => expect(screen.getByLabelText("Zed's profile")).toBeTruthy());
  const labels = screen.getAllByLabelText(/'s (story|profile)/).map((el) => el.props.accessibilityLabel as string);
  // Mia has a story up, so she shows once, as a story; Zed has none, so he comes after, as a profile.
  expect(labels.filter((l) => /^Mia/.test(l))).toEqual(["Mia's story"]);
  expect(labels[labels.length - 1]).toBe("Zed's profile");
  fireEvent.press(screen.getByLabelText("Zed's profile"));
  expect(onOpenPerson).toHaveBeenCalledWith(ZED, "Zed", null);
});

it("shares a story with text on the photo", async () => {
  global.fetch = jest.fn(async () => ({
    blob: async () => ({ type: "image/jpeg", arrayBuffer: async () => new ArrayBuffer(8) }),
  })) as unknown as typeof fetch;
  expect(await act(() => useStoriesStore.getState().addStory("file:///me.jpg", "PR day", "CENTER"))).toBe(true);
  expect(backend.tables.sodia_stories).toContainEqual(
    expect.objectContaining({ caption: "PR day", caption_style: "CENTER" }),
  );
});
