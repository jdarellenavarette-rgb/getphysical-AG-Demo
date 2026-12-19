/** The Activity list: what people did, answering follow requests, and the dot on the bell. */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { ActivityView } from "../src/components/sodia/ActivityView";
import { useActivityStore } from "../src/store/activityStore";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const id = (n: number) => `6f1c2a3e-1111-4c4c-9a9a-00000000000${n}`;
const row = (n: number, kind: string, extra: Record<string, unknown> = {}) => ({
  id: id(n),
  kind,
  actor_id: id(9),
  actor_name: "Ana Cruz",
  actor_avatar: null,
  post_id: null,
  post_media: null,
  excerpt: null,
  created_at: new Date().toISOString(),
  read_at: null,
  request_open: false,
  ...extra,
});

function renderActivity(handlers: Partial<React.ComponentProps<typeof ActivityView>> = {}) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ActivityView
        visible
        onBack={jest.fn()}
        onOpenPost={jest.fn()}
        onOpenPerson={jest.fn()}
        onOpenCoaches={jest.fn()}
        {...handlers}
      />
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  backend.userId = "user-1";
  backend.rpcCalls.length = 0;
  backend.tables = { follows: [{ follower_id: id(9), followee_id: "user-1", status: "PENDING" }] };
  backend.rpc = {
    my_notifications: () => ({
      data: [
        row(1, "FOLLOW_REQUEST", { request_open: true }),
        row(2, "COMMENT", { post_id: id(5), excerpt: "Strong!" }),
      ],
      error: null,
    }),
    mark_notifications_read: () => ({ data: null, error: null }),
  };
  useActivityStore.getState().reset();
});

describe("activity", () => {
  it("lists what people did and marks it seen", async () => {
    await act(() => useActivityStore.getState().refresh());
    expect(useActivityStore.getState().unread).toBe(2);
    const onOpenPost = jest.fn();
    renderActivity({ onOpenPost });
    expect(await screen.findByText(/commented: Strong!/)).toBeTruthy();
    await waitFor(() => expect(useActivityStore.getState().unread).toBe(0));
    expect(backend.rpcCalls.map((c) => c.name)).toContain("mark_notifications_read");

    fireEvent.press(screen.getByLabelText(/Ana Cruz commented/));
    expect(onOpenPost).toHaveBeenCalledWith(id(5));
  });

  it("accepts a follow request from the list", async () => {
    renderActivity();
    fireEvent.press(await screen.findByText("Accept"));
    await waitFor(() => expect(backend.tables.follows?.[0]?.status).toBe("ACCEPTED"));
    expect(await screen.findByText(/started following you/)).toBeTruthy();
    expect(screen.queryByText("Accept")).toBeNull();
  });

  it("declining removes the request", async () => {
    renderActivity();
    fireEvent.press(await screen.findByText("Decline"));
    await waitFor(() => expect(backend.tables.follows).toEqual([]));
    expect(screen.queryByText(/asked to follow you/)).toBeNull();
  });

  it("says when the list couldn't load, with a way to retry", async () => {
    backend.rpc.my_notifications = () => ({ data: null, error: { message: "boom" } });
    renderActivity();
    expect(await screen.findByText("Activity didn't load")).toBeTruthy();
    expect(screen.getByText("Retry")).toBeTruthy();
  });
});
