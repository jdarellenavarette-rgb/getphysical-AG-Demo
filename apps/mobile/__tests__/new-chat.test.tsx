/** Starting a chat: suggestions, searching people, and messaging one of your businesses. */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { NewChatButton } from "../src/components/sodia/NewChatButton";
import { useCrmMessagingStore } from "../src/store/crmMessagingStore";
import { useEcosystemStore } from "../src/store/ecosystemStore";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const FE = "6f1c2a3e-4444-4c4c-9a9a-000000000001";
const ANA = "6f1c2a3e-4444-4c4c-9a9a-000000000002";

const wrap = (onSelectThread = jest.fn()) => {
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewChatButton onSelectThread={onSelectThread} />
    </SafeAreaProvider>,
  );
  return onSelectThread;
};

beforeEach(() => {
  backend.userId = "user-1";
  backend.rpcCalls.length = 0;
  backend.rpc = {
    chat_suggestions: () => ({
      data: [
        { kind: "PERSON", id: FE, name: "Friend Fe", username: "fe", avatar_url: null },
        { kind: "BUSINESS", id: "fac_gym", name: "Iron Gym", username: null, avatar_url: null },
      ],
      error: null,
    }),
    search_people: () => ({
      data: [
        {
          id: ANA,
          name: "Ana Reyes",
          username: "anaruns",
          avatar_url: null,
          is_private: false,
          follow_status: "NONE",
        },
      ],
      error: null,
    }),
    open_direct_conversation: () => ({ data: "conv-ana", error: null }),
    ensure_facility_conversation: () => ({ data: "conv-gym", error: null }),
  };
  useEcosystemStore.setState({ isGuest: false });
  useCrmMessagingStore.setState({ threads: [], threadMessages: {}, lastError: null });
});

it("suggests people you follow and your businesses", async () => {
  wrap();
  fireEvent.press(screen.getByLabelText("New message"));
  expect(await screen.findByText("Friend Fe")).toBeTruthy();
  expect(screen.getByText("Suggested")).toBeTruthy();
  expect(screen.getByText("Iron Gym")).toBeTruthy();
  expect(screen.getByText("Your businesses")).toBeTruthy();
});

it("finds anyone by name and opens a chat with them", async () => {
  const onSelect = wrap();
  fireEvent.press(screen.getByLabelText("New message"));
  await screen.findByText("Friend Fe");
  fireEvent.changeText(screen.getByLabelText("Search people and businesses"), "ana");
  expect(await screen.findByText("Ana Reyes")).toBeTruthy();
  expect(screen.queryByText("Iron Gym")).toBeNull();
  await act(async () => fireEvent.press(screen.getByLabelText("Message Ana Reyes")));
  await waitFor(() =>
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "conv-ana", name: "Ana Reyes" })),
  );
});

it("messages one of your businesses", async () => {
  const onSelect = wrap();
  fireEvent.press(screen.getByLabelText("New message"));
  await screen.findByText("Iron Gym");
  await act(async () => fireEvent.press(screen.getByLabelText("Message Iron Gym")));
  expect(backend.rpcCalls).toContainEqual({
    name: "ensure_facility_conversation",
    args: { p_facility_id: "fac_gym" },
  });
  expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "conv-gym", type: "facility" }));
});
