/** The business screens in the app follow the businesses a person works at, against a stand-in backend. */
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { manilaDays, type Workplace } from "sodia-core";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { SettingsBusinessCard } from "../src/components/common/SettingsBusinessCard";
import { WorkspaceModal } from "../src/components/business/WorkspaceModal";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement) => <SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>;
const USER = "user-1";
const business = (id: string, name: string, kind: string, closed: string | null = null) => ({
  id,
  name,
  business_kind: kind,
  closed_at: closed,
});

jest.setTimeout(30000);

beforeEach(() => {
  backend.tables = {};
  backend.rpc = {};
  backend.userId = USER;
  backend.rpcCalls.length = 0;
});

describe("your businesses in Settings", () => {
  it("lists open businesses the person works at, with the workspace and role, and opens one", async () => {
    backend.tables.facility_staff = [
      { user_id: USER, role: "STAFF", facilities: business("fac_b", "Iron Temple", "GYM") },
      { user_id: USER, role: "OWNER", facilities: business("fac_a", "Court Club", "CLUB") },
      { user_id: USER, role: "OWNER", facilities: business("demo_x", "Sample Gym", "GYM") },
      { user_id: USER, role: "ADMIN", facilities: business("fac_c", "Closed Gym", "GYM", "2026-12-01T00:00:00Z") },
      { user_id: "someone-else", role: "OWNER", facilities: business("fac_d", "Not Mine", "GYM") },
    ];
    const onOpen = jest.fn();
    render(wrap(<SettingsBusinessCard enabled onOpenWorkplace={onOpen} />));
    expect(await screen.findByText("Court Club")).toBeTruthy();
    expect(screen.getByText("Clubdash · Owner")).toBeTruthy();
    expect(screen.getByText("GymDash · Front desk")).toBeTruthy();
    expect(screen.queryByText("Sample Gym")).toBeNull();
    expect(screen.queryByText("Closed Gym")).toBeNull();
    expect(screen.queryByText("Not Mine")).toBeNull();

    fireEvent.press(screen.getByLabelText("Open Iron Temple in GymDash"));
    expect(onOpen).toHaveBeenCalledWith({ facilityId: "fac_b", name: "Iron Temple", kind: "GYM", role: "STAFF" });
  });

  it("shows nothing to someone who works nowhere", async () => {
    backend.tables.facility_staff = [];
    render(wrap(<SettingsBusinessCard enabled onOpenWorkplace={jest.fn()} />));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByText("YOUR BUSINESSES")).toBeNull();
  });
});

describe("a workspace's screen", () => {
  const open = (workplace: Workplace) => render(wrap(<WorkspaceModal workplace={workplace} onClose={jest.fn()} />));

  it("GymDash front desk gets the check-in scanner", () => {
    open({ facilityId: "fac_b", name: "Iron Temple", kind: "GYM", role: "STAFF" });
    expect(screen.getByText("GYMDASH")).toBeTruthy();
    expect(screen.getByText("Scan a pass")).toBeTruthy();
    expect(screen.getByText("Open GymDash on the web")).toBeTruthy();
  });

  it("Clubdash shows today's court bookings only", async () => {
    const [today, tomorrow] = manilaDays(new Date(), 2);
    backend.tables.space_bookings = [
      {
        id: "11111111-1111-4111-8111-111111111111",
        facility_id: "fac_a",
        status: "CONFIRMED",
        starts_at: `${today}T18:00:00+08:00`,
        ends_at: `${today}T19:00:00+08:00`,
        booked_for: "Doubles pair",
        price_php: 450,
        facility_spaces: { name: "Court 1" },
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        facility_id: "fac_a",
        status: "CONFIRMED",
        starts_at: `${tomorrow}T09:00:00+08:00`,
        ends_at: `${tomorrow}T10:00:00+08:00`,
        booked_for: "Tomorrow's game",
        price_php: 300,
        facility_spaces: { name: "Court 2" },
      },
    ];
    open({ facilityId: "fac_a", name: "Court Club", kind: "CLUB", role: "OWNER" });
    expect(await screen.findByText("Doubles pair")).toBeTruthy();
    expect(screen.getByText("₱450.00")).toBeTruthy();
    expect(screen.queryByText("Tomorrow's game")).toBeNull();
  });

  it("CoachDash lists clients and when they last trained", async () => {
    backend.rpc.coach_roster = () => ({
      data: [
        {
          client_id: "33333333-3333-4333-8333-333333333333",
          name: "Ana Reyes",
          username: "ana",
          avatar_url: null,
          status: "ACTIVE",
          last_workout_at: null,
          workouts_7d: 0,
        },
        {
          client_id: "44444444-4444-4444-8444-444444444444",
          name: "Ben Cruz",
          username: "ben",
          avatar_url: null,
          status: "PENDING",
          last_workout_at: null,
          workouts_7d: null,
        },
      ],
      error: null,
    });
    open({ facilityId: "fac_coach", name: "Coach Cai", kind: "COACH", role: "OWNER" });
    expect(await screen.findByText("Ana Reyes")).toBeTruthy();
    expect(screen.getByText("Nothing logged yet")).toBeTruthy();
    expect(screen.getByText("Invitation waiting for an answer")).toBeTruthy();
  });

  it("Organizer Pro lists upcoming events, and offers a retry when they can't be read", async () => {
    backend.rpc.facility_events = () => ({ data: null, error: { message: "Failed to fetch" } });
    open({ facilityId: "fac_org", name: "Weekend Runs", kind: "ORGANIZER", role: "OWNER" });
    expect(await screen.findByText("You're offline")).toBeTruthy();

    backend.rpc.facility_events = () => ({
      data: [
        {
          id: "55555555-5555-4555-8555-555555555555",
          title: "Sunrise 10K",
          starts_at: new Date(Date.now() + 86_400_000).toISOString(),
          ends_at: null,
          capacity: 100,
          status: "PUBLISHED",
          registered: 42,
          checked_in: 0,
        },
        {
          id: "66666666-6666-4666-8666-666666666666",
          title: "Last month's run",
          starts_at: "2026-01-01T00:00:00Z",
          ends_at: null,
          capacity: null,
          status: "PUBLISHED",
          registered: 10,
          checked_in: 9,
        },
      ],
      error: null,
    });
    fireEvent.press(screen.getByText("Retry"));
    expect(await screen.findByText("Sunrise 10K")).toBeTruthy();
    expect(screen.getByText("42/100 signed up")).toBeTruthy();
    expect(screen.queryByText("Last month's run")).toBeNull();
  });
});
