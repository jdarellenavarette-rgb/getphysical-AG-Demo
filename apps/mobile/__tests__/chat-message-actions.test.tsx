/** Unsend, delete for me, edit and reactions in chats. */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { CrmChatMessage } from "sodia-core";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { DMChatView } from "../src/components/sodia/DMChatView";
import type { DMThread } from "../src/components/sodia/InboxView";
import { useCrmMessagingStore } from "../src/store/crmMessagingStore";
import { deleteForMe, editMessage, reactToMessage, unsendMessage } from "../src/store/chatMessageActions";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const CHAT = "6f1c2a3e-2222-4c4c-9a9a-0000000000d1";
const ok = () => ({ data: null, error: null });
const thread = (extra: Partial<DMThread> = {}): DMThread => ({
  id: CHAT,
  name: "Ben",
  avatar: "",
  lastMessage: "",
  timeAgo: "",
  unreadCount: 0,
  type: "direct",
  ...extra,
});
const message = (id: string, text: string, extra: Partial<CrmChatMessage> = {}): CrmChatMessage => ({
  id,
  threadId: CHAT,
  senderId: "me",
  senderName: "You",
  text,
  createdAt: new Date().toISOString(),
  time: "9:00",
  ...extra,
});
const wrap = (t: DMThread = thread()) =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <DMChatView thread={t} onBack={jest.fn()} />
    </SafeAreaProvider>,
  );
const messagesNow = () => useCrmMessagingStore.getState().threadMessages[CHAT] ?? [];

beforeEach(() => {
  backend.userId = "user-1";
  backend.rpcCalls.length = 0;
  backend.rpc = {
    edit_message: ok,
    unsend_message: ok,
    delete_message_for_me: ok,
    react_to_message: ok,
    my_message_files_to_remove: () => ({ data: [], error: null }),
  };
  useCrmMessagingStore.setState({
    threads: [thread({ lastMessage: "see you at 6" })],
    threadMessages: { [CHAT]: [message("m1", "hello"), message("m2", "see you at 6")] },
    lastError: null,
  });
});

describe("message actions", () => {
  it("edits a message: it shows the new text, marked edited", async () => {
    expect(await editMessage(CHAT, "m2", "see you at 7")).toBe(true);
    expect(backend.rpcCalls).toContainEqual({
      name: "edit_message",
      args: { p_message_id: "m2", p_body: "see you at 7" },
    });
    expect(messagesNow()[1]).toEqual(expect.objectContaining({ text: "see you at 7", editedAt: expect.any(String) }));
    expect(useCrmMessagingStore.getState().threads[0]?.lastMessage).toBe("see you at 7");
  });

  it("puts the message back when an edit can't be saved", async () => {
    backend.rpc.edit_message = () => ({ data: null, error: { message: "EDIT_WINDOW_OVER" } });
    expect(await editMessage(CHAT, "m2", "late")).toBe(false);
    expect(messagesNow()[1]?.text).toBe("see you at 6");
    expect(useCrmMessagingStore.getState().lastError).toMatch(/48 hours/);
  });

  it("unsends for everyone: the bubble says so and the chat list too", async () => {
    expect(await unsendMessage(CHAT, "m2")).toBe(true);
    expect(messagesNow()[1]).toEqual(expect.objectContaining({ unsent: true, text: "" }));
    expect(useCrmMessagingStore.getState().threads[0]?.lastMessage).toBe("Message unsent");
    await wrap();
    expect(screen.getByText("You unsent a message")).toBeTruthy();
  });

  it("deletes for me only, and puts it back in its place if that fails", async () => {
    backend.rpc.delete_message_for_me = () => ({ data: null, error: { message: "Failed to fetch" } });
    expect(await deleteForMe(CHAT, "m1")).toBe(false);
    expect(messagesNow().map((m) => m.id)).toEqual(["m1", "m2"]);
    backend.rpc.delete_message_for_me = ok;
    expect(await deleteForMe(CHAT, "m1")).toBe(true);
    expect(messagesNow().map((m) => m.id)).toEqual(["m2"]);
  });

  it("reacts, changes the reaction, and takes it back", async () => {
    await reactToMessage(CHAT, "m1", "🔥");
    await reactToMessage(CHAT, "m1", "❤️");
    expect(messagesNow()[0]?.reactions).toEqual([{ userId: "user-1", emoji: "❤️" }]);
    await reactToMessage(CHAT, "m1", null);
    expect(messagesNow()[0]?.reactions).toEqual([]);
    expect(backend.rpcCalls.at(-1)).toEqual({ name: "react_to_message", args: { p_message_id: "m1", p_emoji: null } });
  });
});

describe("in the chat", () => {
  it("a long press offers reactions, edit, unsend and delete", async () => {
    await wrap();
    fireEvent(screen.getByText("hello"), "longPress");
    await act(async () => fireEvent.press(screen.getByLabelText("React with 💪")));
    await waitFor(() => expect(screen.getByLabelText("💪 1, including you")).toBeTruthy());

    fireEvent(screen.getByText("hello"), "longPress");
    fireEvent.press(screen.getByText("Edit"));
    expect(screen.getByText("Editing message")).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText("Message"), "hello there");
    await act(async () => fireEvent.press(screen.getByLabelText("Save edit")));
    expect(await screen.findByText("hello there")).toBeTruthy();
    expect(screen.getByText("edited")).toBeTruthy();

    fireEvent(screen.getByText("hello there"), "longPress");
    fireEvent.press(screen.getByText("Unsend for everyone"));
    expect(screen.getByText("Unsend this message?")).toBeTruthy();
    await act(async () => fireEvent.press(screen.getAllByText("Unsend for everyone")[0]!));
    expect(await screen.findByText("You unsent a message")).toBeTruthy();
  });

  it("someone else's message can only be reacted to or deleted for me", async () => {
    useCrmMessagingStore.setState({ threadMessages: { [CHAT]: [message("m3", "yo", { senderId: "user-2" })] } });
    await wrap();
    fireEvent(screen.getByText("yo"), "longPress");
    expect(screen.getByLabelText("React with ❤️")).toBeTruthy();
    expect(screen.getByText("Delete for me")).toBeTruthy();
    expect(screen.queryByText("Edit")).toBeNull();
    expect(screen.queryByText("Unsend for everyone")).toBeNull();
  });

  it("chats with a business keep their records: delete for me only", async () => {
    await wrap(thread({ type: "facility" }));
    fireEvent(screen.getByText("hello"), "longPress");
    expect(screen.queryByLabelText("React with ❤️")).toBeNull();
    expect(screen.queryByText("Edit")).toBeNull();
    expect(screen.getByText("Delete for me")).toBeTruthy();
  });
});
