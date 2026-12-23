/** Replies, "typing…", "Active now", link cards, activity status and recent searches. */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { CrmChatMessage } from "sodia-core";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { deliverBroadcast } from "./helpers/fakeSupabase";
import { DMChatView } from "../src/components/sodia/DMChatView";
import type { DMThread } from "../src/components/sodia/InboxView";
import { useCrmMessagingStore } from "../src/store/crmMessagingStore";
import { ActivityStatusRow } from "../src/components/common/ActivityStatusRow";
import { RecentSearches } from "../src/components/common/RecentSearches";
import { useRecentSearches } from "../src/store/recentSearchStore";
import { activeLabel } from "../src/services/presenceService";
import { GUEST_PROFILE, useEcosystemStore } from "../src/store/ecosystemStore";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const CHAT = "6f1c2a3e-2222-4c4c-9a9a-0000000000e1";
const BEN = "6f1c2a3e-2222-4c4c-9a9a-0000000000b2";
const thread: DMThread = {
  id: CHAT,
  name: "Ben",
  avatar: "",
  lastMessage: "",
  timeAgo: "",
  unreadCount: 0,
  type: "direct",
  otherUserId: BEN,
};
const message = (id: string, text: string, extra: Partial<CrmChatMessage> = {}): CrmChatMessage => ({
  id,
  threadId: CHAT,
  senderId: BEN,
  senderName: "Ben",
  text,
  createdAt: new Date().toISOString(),
  time: "9:00",
  ...extra,
});
const wrap = (ui: React.ReactElement) => render(<SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>);

beforeEach(() => {
  backend.userId = "user-1";
  backend.rpcCalls.length = 0;
  backend.broadcasts.length = 0;
  backend.channels.length = 0;
  backend.tables = { messages: [] };
  backend.rpc = {
    activity_of: () => ({ data: [{ user_id: BEN, last_active_at: new Date().toISOString() }], error: null }),
    my_activity_status: () => ({ data: true, error: null }),
    set_activity_status: () => ({ data: null, error: null }),
    mark_conversation_read: () => ({ data: null, error: null }),
  };
  useEcosystemStore.setState({ isGuest: false, profile: { ...GUEST_PROFILE, id: "user-1", first_name: "Lea" } });
  useCrmMessagingStore.setState({
    threads: [thread],
    threadMessages: { [CHAT]: [message("m1", "Run at 6? https://www.strava.com/routes/123")] },
    lastError: null,
  });
});

it("replies to a message: the reply quotes it and is saved as a reply", async () => {
  wrap(<DMChatView thread={thread} onBack={jest.fn()} />);
  expect(await screen.findByText("Active now")).toBeTruthy();
  expect(screen.getByLabelText("Open strava.com")).toBeTruthy();

  fireEvent(screen.getByText(/Run at 6\?/), "longPress");
  fireEvent.press(screen.getByText("Reply"));
  expect(screen.getByText("Replying to Ben")).toBeTruthy();
  fireEvent.changeText(screen.getByLabelText("Message"), "Yes!");
  await act(async () => fireEvent.press(screen.getByLabelText("Send message")));

  expect(backend.tables.messages).toEqual([expect.objectContaining({ body: "Yes!", reply_to_id: "m1" })]);
  expect(screen.queryByText("Replying to Ben")).toBeNull();
  expect(screen.getByLabelText(/^Reply to Ben: Run at 6\?/)).toBeTruthy();
});

it("shows typing… from the other person, and tells them when you type, on the chat's private channel", async () => {
  wrap(<DMChatView thread={thread} onBack={jest.fn()} />);
  await screen.findByText("Active now");
  expect(backend.channels).toContainEqual(expect.objectContaining({ topic: `typing:${CHAT}`, isPrivate: true }));
  act(() => deliverBroadcast(backend, `typing:${CHAT}`, "typing", { userId: BEN }));
  expect(screen.getByText("typing…")).toBeTruthy();
  fireEvent.changeText(screen.getByLabelText("Message"), "O");
  expect(backend.broadcasts).toEqual([{ topic: `typing:${CHAT}`, event: "typing", payload: { userId: "user-1" } }]);
});

it("says when someone was last active, and nothing after a day", () => {
  const now = Date.parse("2026-12-23T12:00:00Z");
  expect(activeLabel("2026-12-23T11:58:00Z", now)).toBe("Active now");
  expect(activeLabel("2026-12-23T11:30:00Z", now)).toBe("Active 30m ago");
  expect(activeLabel("2026-12-23T07:00:00Z", now)).toBe("Active 5h ago");
  expect(activeLabel("2026-12-21T07:00:00Z", now)).toBeNull();
});

it("activity status can be turned off in Settings", async () => {
  wrap(<ActivityStatusRow visible />);
  const toggle = await screen.findByLabelText("Show activity status");
  await act(async () => fireEvent(toggle, "valueChange", false));
  expect(backend.rpcCalls).toContainEqual({ name: "set_activity_status", args: { p_show: false } });
});

it("keeps recent searches, newest first, each removable, and clears them", async () => {
  const person = (id: string, name: string) => ({
    id,
    name,
    username: name.toLowerCase(),
    avatar_url: null,
    is_private: false,
    follow_status: "NONE" as const,
  });
  act(() => {
    useRecentSearches.getState().clear();
    useRecentSearches.getState().addPerson(person("6f1c2a3e-2222-4c4c-9a9a-0000000000c1", "Cara"));
    useRecentSearches.getState().addPlace({ id: "gym-1", name: "Iron Gym", image: null });
    useRecentSearches.getState().addPerson(person("6f1c2a3e-2222-4c4c-9a9a-0000000000c1", "Cara"));
  });
  const onOpenPerson = jest.fn();
  wrap(<RecentSearches onOpenPerson={onOpenPerson} onOpenPlace={jest.fn()} />);
  expect(useRecentSearches.getState().items.map((i) => (i.kind === "person" ? i.person.name : i.name))).toEqual([
    "Cara",
    "Iron Gym",
  ]);
  fireEvent.press(screen.getByLabelText("Open Cara"));
  expect(onOpenPerson).toHaveBeenCalledWith(expect.objectContaining({ name: "Cara" }));
  fireEvent.press(screen.getByLabelText("Remove Iron Gym from recent searches"));
  await waitFor(() => expect(screen.queryByText("Iron Gym")).toBeNull());
  fireEvent.press(screen.getByText("Clear all"));
  await waitFor(() => expect(screen.queryByText("Cara")).toBeNull());
});
