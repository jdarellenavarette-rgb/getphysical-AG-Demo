/** Finding people (and places) from the top bar and from Discover. */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { FacilityRow } from "sodia-core";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { SearchModal } from "../src/components/common/SearchModal";
import { DiscoverPeopleList } from "../src/components/discover/DiscoverPeopleList";
import { useEcosystemStore } from "../src/store/ecosystemStore";
import { useMemberStore } from "../src/store/memberStore";
import { useFeedStore } from "../src/store/feedStore";
import { usePersonSheet } from "../src/store/personSheetStore";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const MARIA = "6f1c2a3e-1111-4c4c-9a9a-000000000001";
const person = (id: string, name: string, username: string, extra: Record<string, unknown> = {}) => ({
  id,
  name,
  username,
  avatar_url: null,
  is_private: false,
  follow_status: "NONE",
  ...extra,
});
const wrap = (ui: React.ReactElement) => render(<SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>);

beforeEach(() => {
  backend.userId = "user-1";
  backend.rpcCalls.length = 0;
  backend.tables = { follows: [], profiles: [{ id: MARIA, is_private: false }] };
  backend.rpc = {
    search_people: () => ({ data: [person(MARIA, "Maria Santos", "mariaruns")], error: null }),
  };
  // Venues already loaded, as Discover leaves them.
  useEcosystemStore
    .getState()
    .setLiveFacilities([
      { id: "fac_1", name: "Iron Gym Marikina", category: "Gym", address: "Marikina" } as FacilityRow,
      { id: "fac_2", name: "Court One", category: "Courts", address: "Pasig" } as FacilityRow,
    ]);
  useMemberStore.setState({ refreshVenues: async () => undefined });
  useFeedStore.setState({ followedUserIds: {} });
  usePersonSheet.getState().show(null);
});

describe("search from the top bar", () => {
  it("finds people and places, and opens what you tap", async () => {
    const onOpenPerson = jest.fn();
    const onOpenPlace = jest.fn();
    wrap(<SearchModal visible onClose={jest.fn()} onOpenPerson={onOpenPerson} onOpenPlace={onOpenPlace} />);
    fireEvent.changeText(screen.getByLabelText("Search people and places"), "mar");
    expect(await screen.findByText("Maria Santos")).toBeTruthy();
    expect(screen.getByText("Iron Gym Marikina")).toBeTruthy();
    expect(screen.queryByText("Court One")).toBeNull();
    expect(backend.rpcCalls).toContainEqual({ name: "search_people", args: { p_query: "mar" } });

    fireEvent.press(screen.getByLabelText("Maria Santos, @mariaruns"));
    expect(onOpenPerson).toHaveBeenCalledWith(expect.objectContaining({ id: MARIA }));
    fireEvent.press(screen.getByText("Iron Gym Marikina"));
    expect(onOpenPlace).toHaveBeenCalledWith(expect.objectContaining({ id: "fac_1" }));
  });

  it("follows someone from the results", async () => {
    wrap(<SearchModal visible onClose={jest.fn()} onOpenPerson={jest.fn()} onOpenPlace={jest.fn()} />);
    fireEvent.changeText(screen.getByLabelText("Search people and places"), "maria");
    fireEvent.press(await screen.findByLabelText("Follow Maria Santos"));
    expect(screen.getByLabelText("Following Maria Santos")).toBeTruthy();
    await waitFor(() => expect(backend.tables.follows).toHaveLength(1));
  });

  it("tells a guest to sign in to find people, and still finds places", async () => {
    backend.userId = null;
    wrap(<SearchModal visible onClose={jest.fn()} onOpenPerson={jest.fn()} onOpenPlace={jest.fn()} />);
    fireEvent.changeText(screen.getByLabelText("Search people and places"), "court");
    expect(await screen.findByText("Sign in to find people.")).toBeTruthy();
    expect(screen.getByText("Court One")).toBeTruthy();
  });
});

describe("Discover's People filter", () => {
  it("lists matching people and opens a profile", async () => {
    wrap(<DiscoverPeopleList query="@mariaruns" />);
    fireEvent.press(await screen.findByLabelText("Maria Santos, @mariaruns"));
    expect(usePersonSheet.getState().athlete?.userId).toBe(MARIA);
  });

  it("says when no one matches", async () => {
    backend.rpc.search_people = () => ({ data: [], error: null });
    wrap(<DiscoverPeopleList query="zzz" />);
    expect(await screen.findByText('No one called "zzz"')).toBeTruthy();
  });

  it("asks for a name until enough is typed", () => {
    wrap(<DiscoverPeopleList query="m" />);
    expect(screen.getByText("Find people")).toBeTruthy();
    act(() => undefined);
  });
});
