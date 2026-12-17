/** Direct messages use a real conversation, and only a saved message counts as sent. */
import { act } from "@testing-library/react-native";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { useCrmMessagingStore } from "../src/store/crmMessagingStore";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const PERSON = { userId: "user-2", name: "Ana Cruz", avatar: "" };

beforeEach(async () => {
  backend.tables = { conversations: [], messages: [] };
  backend.failing = {};
  backend.userId = "user-1";
  backend.rpc = { open_direct_conversation: () => ({ data: "conv-1", error: null }) };
  useCrmMessagingStore.setState({ threads: [], threadMessages: {}, lastError: null });
  await act(() => useCrmMessagingStore.getState().refreshInbox());
});

describe("direct messages", () => {
  it("opens the conversation in the account and sends into it", async () => {
    const thread = await useCrmMessagingStore.getState().openDirectThread(PERSON);
    expect(thread?.id).toBe("conv-1");
    expect(backend.rpcCalls.at(-1)).toEqual({ name: "open_direct_conversation", args: { p_other_user_id: "user-2" } });

    const sent = await act(() => useCrmMessagingStore.getState().sendMessage("conv-1", "See you at 6?"));
    expect(sent).toBe(true);
    expect(backend.tables.messages).toEqual([
      expect.objectContaining({ conversation_id: "conv-1", body: "See you at 6?" }),
    ]);
    const shown = useCrmMessagingStore.getState().threadMessages["conv-1"] ?? [];
    expect(shown.map((m) => [m.text, m.id.startsWith("pending_")])).toEqual([["See you at 6?", false]]);
    expect(useCrmMessagingStore.getState().threads[0]?.lastMessage).toBe("See you at 6?");
  });

  it("takes back a message that was not saved and says so", async () => {
    backend.failing.messages = "TypeError: Network request failed";
    const sent = await act(() => useCrmMessagingStore.getState().sendMessage("conv-1", "Hello"));
    expect(sent).toBe(false);
    expect(useCrmMessagingStore.getState().threadMessages["conv-1"]).toEqual([]);
    expect(useCrmMessagingStore.getState().lastError).toBe("Message not sent. Check your connection and retry.");
  });

  it("does not pretend to send while signed out", async () => {
    backend.userId = null;
    await act(() => useCrmMessagingStore.getState().refreshInbox());
    expect(await useCrmMessagingStore.getState().openDirectThread(PERSON)).toBeNull();
    expect(await useCrmMessagingStore.getState().sendMessage("conv-1", "Hello")).toBe(false);
    expect(backend.tables.messages).toEqual([]);
  });
});
