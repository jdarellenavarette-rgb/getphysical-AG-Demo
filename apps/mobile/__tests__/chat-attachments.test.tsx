/** Telegram-style chats: photos, videos and files, links, and disappearing messages. */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { DMChatView } from "../src/components/sodia/DMChatView";
import type { DMThread } from "../src/components/sodia/InboxView";
import { useCrmMessagingStore } from "../src/store/crmMessagingStore";
import { sendAttachment, setDisappearing } from "../src/store/chatAttachmentSend";
import { cleanUpExpiredMessageFiles } from "../src/services/chatAttachmentService";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});
jest.mock("expo-document-picker", () => ({
  getDocumentAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: "file:///plan.pdf", name: "Training plan.pdf", mimeType: "application/pdf", size: 120_000 }],
  })),
}));

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const CHAT = "6f1c2a3e-1111-4c4c-9a9a-0000000000c1";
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
const photo = { uri: "file:///beach.jpg", name: "beach.jpg", mime: "image/jpeg", size: 2048, kind: "PHOTO" as const };
const wrap = async (t: DMThread) => {
  const view = render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <DMChatView thread={t} onBack={jest.fn()} />
    </SafeAreaProvider>,
  );
  // Let the chat find out who is signed in.
  await act(async () => undefined);
  return view;
};

beforeEach(() => {
  backend.userId = "user-1";
  backend.failing = {};
  backend.uploads.length = 0;
  backend.rpcCalls.length = 0;
  backend.tables = { messages: [] };
  backend.rpc = { set_disappearing_messages: () => ({ data: null, error: null }) };
  useCrmMessagingStore.setState({ threads: [thread()], threadMessages: { [CHAT]: [] }, lastError: null });
  global.fetch = jest.fn(async () => ({
    blob: async () => ({ size: 2048, type: "image/jpeg", arrayBuffer: async () => new ArrayBuffer(8) }),
  })) as unknown as typeof fetch;
});

describe("attachments", () => {
  it("uploads to the chat's private folder and saves the message", async () => {
    expect(await sendAttachment(CHAT, photo, "Sunset run")).toBe(true);
    expect(backend.uploads[0]).toEqual(expect.objectContaining({ bucket: "message-media", contentType: "image/jpeg" }));
    expect(backend.uploads[0]?.path).toMatch(new RegExp(`^${CHAT}/user-1/.+-beach\\.jpg$`));
    expect(backend.tables.messages?.[0]).toEqual(
      expect.objectContaining({
        body: "Sunset run",
        attachment_kind: "PHOTO",
        attachment_path: backend.uploads[0]?.path,
      }),
    );
    const [sent] = useCrmMessagingStore.getState().threadMessages[CHAT] ?? [];
    expect(sent?.id).not.toMatch(/^pending_/);
    expect(sent?.attachment?.path).toBe(backend.uploads[0]?.path);
  });

  it("is taken back, and its upload removed, when the message can't be saved", async () => {
    backend.failing.messages = "RATE_LIMITED";
    expect(await sendAttachment(CHAT, photo, "")).toBe(false);
    expect(backend.uploads).toEqual([]);
    expect(useCrmMessagingStore.getState().threadMessages[CHAT]).toEqual([]);
    expect(useCrmMessagingStore.getState().lastError).toMatch(/too fast/);
  });

  it("picks a file, shows it ready to send, and sends it with a caption", async () => {
    await wrap(thread());
    fireEvent.press(screen.getByLabelText("Attach a photo, video or file"));
    fireEvent.press(screen.getByText("File"));
    expect(await screen.findByText("Training plan.pdf")).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText("Message"), "Here's the plan");
    fireEvent.press(screen.getByLabelText("Send message"));
    await waitFor(() =>
      expect(backend.tables.messages?.[0]).toEqual(
        expect.objectContaining({
          body: "Here's the plan",
          attachment_kind: "FILE",
          attachment_name: "Training plan.pdf",
        }),
      ),
    );
  });

  it("shows photos through a short-lived private link, and links in text can be tapped", async () => {
    useCrmMessagingStore.setState({
      threadMessages: {
        [CHAT]: [
          {
            id: "m1",
            threadId: CHAT,
            senderId: "user-2",
            senderName: "Ben",
            text: "see https://getphysical.fitness",
            createdAt: new Date().toISOString(),
            time: "9:00",
            attachment: {
              kind: "PHOTO",
              path: `${CHAT}/user-2/x-beach.jpg`,
              name: "beach.jpg",
              size: 2048,
              mime: "image/jpeg",
            },
          },
        ],
      },
    });
    await wrap(thread());
    const image = await screen.findByLabelText("Open photo");
    expect(image).toBeTruthy();
    expect(screen.getByRole("link")).toBeTruthy();
  });

  it("are not offered in a chat with a business, which can't disappear either", async () => {
    await wrap(thread({ type: "facility" }));
    expect(screen.queryByLabelText("Attach a photo, video or file")).toBeNull();
    expect(screen.queryByLabelText("Disappearing messages")).toBeNull();
  });
});

describe("disappearing messages", () => {
  it("can be turned on for both people, and the chat says so", async () => {
    await wrap(thread());
    fireEvent.press(screen.getByLabelText("Disappearing messages"));
    fireEvent.press(screen.getByText("24 hours"));
    await waitFor(() =>
      expect(backend.rpcCalls).toContainEqual({
        name: "set_disappearing_messages",
        args: { p_conversation_id: CHAT, p_seconds: 86400 },
      }),
    );
    expect(await screen.findByText("Messages disappear after 24 hours")).toBeTruthy();
  });

  it("are hidden once their time is up", async () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    useCrmMessagingStore.setState({
      threadMessages: {
        [CHAT]: [
          {
            id: "old",
            threadId: CHAT,
            senderId: "user-2",
            senderName: "Ben",
            text: "gone",
            createdAt: past,
            time: "",
            expiresAt: past,
          },
        ],
      },
    });
    await wrap(thread());
    expect(screen.queryByText("gone")).toBeNull();
  });

  it("leave no files behind: the sender's app removes them", async () => {
    backend.uploads.push({ bucket: "message-media", path: `${CHAT}/user-1/old.mp4` });
    backend.rpc.my_message_files_to_remove = () => ({ data: [{ path: `${CHAT}/user-1/old.mp4` }], error: null });
    backend.rpc.forget_message_files = () => ({ data: 1, error: null });
    await cleanUpExpiredMessageFiles();
    expect(backend.uploads).toEqual([]);
    expect(backend.rpcCalls.map((c) => c.name)).toContain("forget_message_files");
  });

  it("explains when the change can't be saved", async () => {
    backend.rpc.set_disappearing_messages = () => ({ data: null, error: { message: "NOT_AVAILABLE" } });
    expect(await act(() => setDisappearing(CHAT, 86400))).toMatch(/keep their messages/);
  });
});
