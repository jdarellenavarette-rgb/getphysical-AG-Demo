/** "Is this you?": a business's record offered to the member, against a stand-in backend. */
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { MyVenuesModal } from "../src/components/profile/MyVenuesModal";
import { SettingsMemberCard } from "../src/components/common/SettingsMemberCard";
import { GUEST_PROFILE, useEcosystemStore } from "../src/store/ecosystemStore";
import { useMemberStore } from "../src/store/memberStore";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement) => <SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>;
const RECORD = "99999999-0000-4000-8000-000000000001";

const suggestion = (linksAtOnce: boolean) => ({
  contact_id: RECORD,
  facility_id: "fac_gym",
  facility_name: "Iron Temple",
  record_name: "Jo Rivera",
  links_at_once: linksAtOnce,
});

jest.setTimeout(30000);

beforeEach(() => {
  backend.rpc = { my_memberships: () => ({ data: [], error: null }) };
  backend.userId = "user-1";
  backend.rpcCalls.length = 0;
  useMemberStore.getState().resetMember();
  useEcosystemStore.setState({ isGuest: false, profile: { ...GUEST_PROFILE, id: "user-1", username: "jo" } });
});

describe("is this you?", () => {
  it("sends a name match to the business to confirm, and says so", async () => {
    backend.rpc.my_contact_suggestions = () => ({ data: [suggestion(false)], error: null });
    backend.rpc.answer_contact_suggestion = () => ({ data: "PENDING", error: null });
    render(wrap(<MyVenuesModal visible onClose={jest.fn()} onFindVenue={jest.fn()} />));
    expect(await screen.findByText(/Iron Temple has a record for “Jo Rivera”/)).toBeTruthy();
    expect(screen.getByText(/they will check and join it to your account/)).toBeTruthy();

    fireEvent.press(screen.getByText("Yes, that's me"));
    expect(await screen.findByText(/Sent. Iron Temple will check it's you/)).toBeTruthy();
    expect(backend.rpcCalls.find((call) => call.name === "answer_contact_suggestion")?.args).toEqual({
      p_contact_id: RECORD,
      p_is_me: true,
    });
    expect(screen.queryByText("Is this you?")).toBeNull();
  });

  it("links an email match at once, and 'not me' hides a record for good", async () => {
    backend.rpc.my_contact_suggestions = () => ({ data: [suggestion(true)], error: null });
    backend.rpc.answer_contact_suggestion = (args) => ({ data: args.p_is_me ? "LINKED" : "DISMISSED", error: null });
    render(wrap(<MyVenuesModal visible onClose={jest.fn()} onFindVenue={jest.fn()} />));
    expect(await screen.findByText(/It's under your email/)).toBeTruthy();
    fireEvent.press(screen.getByText("Not me"));
    expect(await screen.findByText("Thanks. We won't ask about that record again.")).toBeTruthy();
  });

  it("keeps the card and says why when the answer can't be saved", async () => {
    backend.rpc.my_contact_suggestions = () => ({ data: [suggestion(true)], error: null });
    backend.rpc.answer_contact_suggestion = () => ({ data: null, error: { message: "ALREADY_LINKED" } });
    render(wrap(<MyVenuesModal visible onClose={jest.fn()} onFindVenue={jest.fn()} />));
    fireEvent.press(await screen.findByText("Yes, that's me"));
    expect(await screen.findByText("This record has already been matched. Nothing was changed.")).toBeTruthy();
    expect(screen.getByText("Is this you?")).toBeTruthy();
  });

  it("shows how many records are waiting in Settings", async () => {
    backend.rpc.my_contact_suggestions = () => ({ data: [suggestion(false)], error: null });
    await act(() => useMemberStore.getState().refreshSuggestions());
    render(wrap(<SettingsMemberCard onOpenMyVenues={jest.fn()} onOpenMyCoaches={jest.fn()} />));
    expect(screen.getByText("1 to check")).toBeTruthy();
  });
});
