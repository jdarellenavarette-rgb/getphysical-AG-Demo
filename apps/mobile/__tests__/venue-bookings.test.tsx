/**
 * Booking a class or a court from the venue sheet, against a stand-in backend.
 * Places, the waitlist, clashes and prices are decided by the database; the app
 * shows them, sends the member's choice, and says plainly when it is refused.
 */
import React from "react";
import { fireEvent, render, screen, waitForElementToBeRemoved } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { VenueClassesSection } from "../src/components/discover/VenueClassesSection";
import { VenueCourtsSection } from "../src/components/discover/VenueCourtsSection";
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
const CLINIC = "88888888-8888-4888-8888-888888888888";
const COURT = "99999999-9999-4999-8999-999999999999";
const inDays = (days: number, hour: number) => {
  const d = new Date(Date.now() + days * 86_400_000);
  return `${new Date(d.getTime() + 8 * 3_600_000).toISOString().slice(0, 10)}T${String(hour).padStart(2, "0")}:00:00+08:00`;
};

jest.setTimeout(30000);

beforeEach(() => {
  backend.tables = { class_bookings: [], space_bookings: [] };
  backend.rpc = {};
  backend.failing = {};
  backend.userId = USER;
  backend.rpcCalls.length = 0;
  useEcosystemStore.setState({ isGuest: false, profile: { ...GUEST_PROFILE, id: USER } });
});

describe("classes", () => {
  const session = (booked: number) => ({
    id: CLINIC,
    title: "Beginner Clinic",
    instructor: "Coach Ana",
    starts_at: inDays(1, 18),
    ends_at: inDays(1, 19),
    capacity: 1,
    price_php: 200,
    status: "SCHEDULED",
    booked,
    waitlist: 0,
    attended: 0,
  });

  it("joins the waitlist of a full class, and leaves it again", async () => {
    backend.rpc.facility_classes = () => ({ data: [session(1)], error: null });
    backend.rpc.book_class = () => {
      backend.tables.class_bookings = [
        { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", session_id: CLINIC, status: "WAITLIST", user_id: USER },
      ];
      return { data: "WAITLIST", error: null };
    };
    backend.rpc.cancel_class_booking = () => {
      backend.tables.class_bookings = [];
      return { data: null, error: null };
    };
    render(wrap(<VenueClassesSection facilityId={VENUE} visible />));
    expect(await screen.findByText("Coach Ana · Full · waitlist open · ₱200.00, pay at the desk")).toBeTruthy();

    fireEvent.press(screen.getByLabelText("Join waitlist: Beginner Clinic"));
    expect(await screen.findByText(/You're on the waitlist/)).toBeTruthy();
    expect(backend.rpcCalls.find((call) => call.name === "book_class")?.args).toEqual({ p_session_id: CLINIC });

    fireEvent.press(screen.getByLabelText("Leave waitlist: Beginner Clinic"));
    expect(await screen.findByLabelText("Join waitlist: Beginner Clinic")).toBeTruthy();
  });

  it("says why a booking was refused", async () => {
    backend.rpc.facility_classes = () => ({ data: [session(0)], error: null });
    backend.rpc.book_class = () => ({ data: null, error: { message: "CLASS_CLOSED" } });
    render(wrap(<VenueClassesSection facilityId={VENUE} visible />));
    fireEvent.press(await screen.findByLabelText("Book: Beginner Clinic"));
    expect(await screen.findByText("This class has closed for booking.")).toBeTruthy();
  });

  it("shows nothing for a venue without classes", async () => {
    backend.rpc.facility_classes = () => ({ data: [], error: null });
    render(wrap(<VenueClassesSection facilityId={VENUE} visible />));
    await screen.findByLabelText("Loading classes").catch(() => null);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByText("CLASSES THIS WEEK")).toBeNull();
  });
});

describe("courts", () => {
  const availability = (taken: { starts_at: string; ends_at: string }[]) => ({
    open: true,
    day: inDays(1, 0).slice(0, 10),
    peak_start_hour: 17,
    peak_end_hour: 21,
    limits: { max_days_ahead: 30, min_minutes: 30, max_minutes: 180, max_upcoming: 3 },
    courts: [
      { id: COURT, name: "Court 1", sport: "Badminton", parent_id: null, rate_php: 300, peak_rate_php: 450, taken },
    ],
  });

  it("books a free time at the peak price, shows it, and cancels it", async () => {
    backend.rpc.court_availability = () => ({ data: availability([]), error: null });
    backend.rpc.book_court = (args) => {
      backend.tables.space_bookings = [
        {
          id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          facility_id: VENUE,
          user_id: USER,
          status: "CONFIRMED",
          space_id: COURT,
          starts_at: args.p_starts_at,
          ends_at: inDays(1, 19),
          price_php: 450,
        },
      ];
      return { data: {}, error: null };
    };
    backend.rpc.cancel_court_booking = () => {
      backend.tables.space_bookings = [];
      return { data: null, error: null };
    };
    render(wrap(<VenueCourtsSection facilityId={VENUE} visible />));
    fireEvent.press((await screen.findAllByRole("radio")).find((r) => r.props.accessibilityState?.selected === false)!);
    fireEvent.press(await screen.findByText("6:00 PM"));
    fireEvent.press(screen.getByText("Book 6:00 PM · ₱450.00 at the desk"));
    expect(await screen.findByText("Booked. Pay at the desk when you arrive.")).toBeTruthy();
    expect(backend.rpcCalls.find((call) => call.name === "book_court")?.args).toEqual({
      p_space_id: COURT,
      p_starts_at: inDays(1, 18),
      p_minutes: 60,
    });
    expect(await screen.findByText("Your bookings here")).toBeTruthy();

    const yours = screen.getByText("Your bookings here");
    fireEvent.press(screen.getByLabelText("Cancel this court booking"));
    await waitForElementToBeRemoved(() => screen.queryByText("Your bookings here"));
    expect(yours).toBeTruthy();
    expect(backend.rpcCalls.some((call) => call.name === "cancel_court_booking")).toBe(true);
    expect(screen.queryByText("Booked. Pay at the desk when you arrive.")).toBeNull();
  });

  it("says when the time was just taken", async () => {
    backend.rpc.court_availability = () => ({ data: availability([]), error: null });
    backend.rpc.book_court = () => ({ data: null, error: { message: "SPACE_ALREADY_BOOKED" } });
    render(wrap(<VenueCourtsSection facilityId={VENUE} visible />));
    fireEvent.press((await screen.findAllByRole("radio")).find((r) => r.props.accessibilityState?.selected === false)!);
    fireEvent.press(await screen.findByText("6:00 PM"));
    fireEvent.press(screen.getByText(/^Book 6:00 PM/));
    expect(await screen.findByText("Someone just booked that time. Choose another.")).toBeTruthy();
  });

  it("asks a guest to sign in before showing free times", async () => {
    backend.userId = null;
    render(wrap(<VenueCourtsSection facilityId={VENUE} visible />));
    expect(await screen.findByText("Sign in to see free times and book.")).toBeTruthy();
    expect(backend.rpcCalls.some((call) => call.name === "court_availability")).toBe(false);
  });
});
