/**
 * A business's page and posts in the member app, against a stand-in backend:
 * following from the venue sheet brings the business's posts into the feed, and
 * the feed shows them next to people's posts.
 */
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { VenueProfileSection } from "../src/components/discover/VenueProfileSection";
import { SodiaFeed } from "../src/components/sodia/SodiaFeed";
import { useBusinessFeedStore } from "../src/store/businessFeedStore";
import { GUEST_PROFILE, useEcosystemStore } from "../src/store/ecosystemStore";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement) => <SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>;
const VENUE = "fac_club";
const USER = "user-1";
const HOUR_AGO = new Date(Date.now() - 3_600_000).toISOString();

const profile = () => ({
  id: VENUE,
  name: "Court Club",
  business_kind: "CLUB",
  about: "Courts open late.",
  logo_url: null,
  followers: backend.tables.business_follows?.length ?? 0,
  is_following: (backend.tables.business_follows ?? []).some((row) => row.user_id === backend.userId),
  is_member: false,
  live_posts: 1,
});

const feedRow = {
  post_id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  facility_id: VENUE,
  business_name: "Court Club",
  business_kind: "CLUB",
  logo_url: null,
  body: "New lights on Court 2.",
  published_at: HOUR_AGO,
  event_id: null,
  event_title: null,
  event_starts_at: null,
  product_id: null,
  product_name: null,
  product_price_php: null,
};

jest.setTimeout(30000);

beforeEach(() => {
  backend.tables = {
    business_follows: [],
    business_posts: [
      { id: feedRow.post_id, facility_id: VENUE, body: feedRow.body, publish_at: HOUR_AGO, status: "PUBLISHED" },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
        facility_id: VENUE,
        body: "Old news",
        publish_at: HOUR_AGO,
        status: "ARCHIVED",
      },
    ],
  };
  backend.rpc = {
    business_profile: () => ({ data: profile(), error: null }),
    business_feed: () => ({
      data: backend.tables.business_follows?.length ? [feedRow] : [],
      error: null,
    }),
  };
  backend.failing = {};
  backend.userId = USER;
  backend.rpcCalls.length = 0;
  useBusinessFeedStore.getState().reset();
  useEcosystemStore.getState().resetSession();
  useEcosystemStore.setState({ isGuest: false, profile: { ...GUEST_PROFILE, id: USER } });
});

describe("following a business", () => {
  it("shows the business's live news, and following counts and can be undone", async () => {
    render(wrap(<VenueProfileSection facilityId={VENUE} visible />));
    expect(await screen.findByText("Courts open late.")).toBeTruthy();
    expect(screen.getByText("New lights on Court 2.")).toBeTruthy();
    expect(screen.queryByText("Old news")).toBeNull();
    expect(screen.getByText("0 followers")).toBeTruthy();

    fireEvent.press(screen.getByLabelText("Follow Court Club"));
    expect(await screen.findByText("1 follower")).toBeTruthy();
    expect(backend.tables.business_follows).toEqual([{ user_id: USER, facility_id: VENUE }]);

    fireEvent.press(await screen.findByLabelText(/^Following Court Club/));
    expect(await screen.findByText("0 followers")).toBeTruthy();
    expect(backend.tables.business_follows).toEqual([]);
  });

  it("puts the button back when following is refused", async () => {
    backend.failing.business_follows = "Failed to fetch";
    render(wrap(<VenueProfileSection facilityId={VENUE} visible />));
    fireEvent.press(await screen.findByLabelText("Follow Court Club"));
    expect(await screen.findByText("You're offline. Reconnect and retry.")).toBeTruthy();
    expect(screen.getByText("0 followers")).toBeTruthy();
    expect(screen.getByLabelText("Follow Court Club")).toBeTruthy();
  });
});

describe("the feed", () => {
  it("shows posts from a followed business, and the empty state before that", async () => {
    render(wrap(<SodiaFeed />));
    expect(await screen.findByText("Your feed is empty")).toBeTruthy();

    backend.tables.business_follows = [{ facility_id: VENUE, user_id: USER }];
    await act(() => useBusinessFeedStore.getState().refresh());
    expect(await screen.findByText("New lights on Court 2.")).toBeTruthy();
    expect(screen.getByText("Court Club")).toBeTruthy();
    expect(screen.queryByText("Your feed is empty")).toBeNull();
  });

  it("says so when the posts can't be loaded, with a retry", async () => {
    backend.rpc.business_feed = () => ({ data: null, error: { message: "Failed to fetch" } });
    render(wrap(<SodiaFeed />));
    expect(await screen.findByText(/Couldn't load news from businesses you follow/)).toBeTruthy();
  });
});
