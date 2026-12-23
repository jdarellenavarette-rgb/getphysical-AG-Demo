/** Customizable profiles and friends: the friend button, details, the friends list, Activity and photos. */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { FriendshipState } from "sodia-core";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { FriendButton } from "../src/components/profile/FriendButton";
import { ProfileDetails } from "../src/components/profile/ProfileDetails";
import { FriendsModal } from "../src/components/profile/FriendsModal";
import { useActivityStore } from "../src/store/activityStore";
import { useEcosystemStore } from "../src/store/ecosystemStore";
import { changeProfileImage } from "../src/services/profileService";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});
jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: false, assets: [{ uri: "file:///me.jpg" }] })),
}));

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const BEN = "6f1c2a3e-5555-4c4c-9a9a-000000000002";
const CARA = "6f1c2a3e-5555-4c4c-9a9a-000000000003";
const wrap = (ui: React.ReactElement) => render(<SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>);

function Harness({ initial }: { initial: FriendshipState }) {
  const [state, setState] = React.useState<FriendshipState>(initial);
  return <FriendButton userId={BEN} name="Ben" state={state} onChange={setState} />;
}

let answered = false;

beforeEach(() => {
  answered = false;
  backend.userId = "user-1";
  backend.rpcCalls.length = 0;
  backend.uploads.length = 0;
  backend.tables = { profiles: [{ id: "user-1", avatar_url: null, cover_url: null }] };
  backend.rpc = {
    send_friend_request: () => ({ data: "OUTGOING", error: null }),
    respond_friend_request: (args) => {
      answered = true;
      return { data: args.p_accept ? "FRIENDS" : "NONE", error: null };
    },
    remove_friend: () => ({ data: null, error: null }),
    friends_of: () => ({
      data: [{ id: CARA, name: "Cara", username: "cara", avatar_url: null, mutual: true }],
      error: null,
    }),
    my_friend_requests: () => ({
      data: answered
        ? []
        : [
            {
              id: BEN,
              name: "Ben",
              username: "ben",
              avatar_url: null,
              requested_at: "2026-12-20T00:00:00Z",
              mutual_count: 2,
            },
          ],
      error: null,
    }),
  };
  useEcosystemStore.setState({ isGuest: false });
  global.fetch = jest.fn(async () => ({
    blob: async () => ({ size: 10, type: "image/jpeg", arrayBuffer: async () => new ArrayBuffer(8) }),
  })) as unknown as typeof fetch;
});

describe("the friend button", () => {
  it("adds a friend, and the request can be taken back", async () => {
    wrap(<Harness initial="NONE" />);
    await act(async () => fireEvent.press(screen.getByText("Add friend")));
    expect(backend.rpcCalls).toContainEqual({ name: "send_friend_request", args: { p_user: BEN } });
    await act(async () => fireEvent.press(screen.getByText("Cancel request")));
    expect(backend.rpcCalls.map((c) => c.name)).toContain("remove_friend");
    expect(screen.getByText("Add friend")).toBeTruthy();
  });

  it("confirms a request someone sent", async () => {
    wrap(<Harness initial="INCOMING" />);
    expect(screen.getByText("Delete")).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText("Confirm")));
    expect(backend.rpcCalls).toContainEqual({ name: "respond_friend_request", args: { p_user: BEN, p_accept: true } });
    expect(screen.getByText("Friends")).toBeTruthy();
  });
});

it("a profile shows counts, city, website and sports", () => {
  const onOpenFriends = jest.fn();
  wrap(
    <ProfileDetails
      summary={{
        bio: "Trail runner",
        city: "Quezon City",
        website_url: "https://ana.run",
        sports: ["Running"],
        friends: 12,
        followers: 1,
        following: 3,
        mutual_friends: 2,
      }}
      onOpenFriends={onOpenFriends}
    />,
  );
  expect(screen.getByText("1 follower")).toBeTruthy();
  expect(screen.getByText("2 mutual friends")).toBeTruthy();
  expect(screen.getByText("Lives in Quezon City")).toBeTruthy();
  expect(screen.getByText("ana.run")).toBeTruthy();
  fireEvent.press(screen.getByText("12 friends"));
  expect(onOpenFriends).toHaveBeenCalled();
});

it("my friends list has my requests, answered right there", async () => {
  wrap(<FriendsModal userId="user-1" name="Me" own onClose={jest.fn()} onOpenPerson={jest.fn()} />);
  expect(await screen.findByText("Cara")).toBeTruthy();
  fireEvent.press(screen.getByText("Requests (1)"));
  expect(screen.getByText("2 mutual friends")).toBeTruthy();
  await act(async () => fireEvent.press(screen.getByText("Confirm")));
  expect(backend.rpcCalls).toContainEqual({ name: "respond_friend_request", args: { p_user: BEN, p_accept: true } });
  await waitFor(() => expect(screen.queryByText("Requests (1)")).toBeNull());
});

it("a friend request in Activity is confirmed with the friend function", async () => {
  const row = {
    id: "n1",
    kind: "FRIEND_REQUEST" as const,
    actor_id: BEN,
    actor_name: "Ben",
    actor_avatar: null,
    post_id: null,
    post_media: null,
    excerpt: null,
    created_at: "2026-12-20T00:00:00Z",
    read_at: null,
    request_open: true,
  };
  useActivityStore.setState({ items: [row] });
  expect(await useActivityStore.getState().answerRequest(row, true)).toBeNull();
  expect(backend.rpcCalls).toContainEqual({ name: "respond_friend_request", args: { p_user: BEN, p_accept: true } });
  expect(useActivityStore.getState().items[0]?.request_open).toBe(false);
});

it("a new profile photo is uploaded to my folder and put on my profile", async () => {
  const result = await changeProfileImage("avatar", null);
  expect(result.ok && result.data).toMatch(/user-1\//);
  expect(backend.uploads[0]?.bucket).toBe("post-media");
  expect(backend.tables.profiles?.[0]).toEqual(
    expect.objectContaining({ avatar_url: expect.stringContaining("user-1/") }),
  );
});
