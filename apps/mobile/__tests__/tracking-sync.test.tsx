/** Training, meals and water reach the member's account, and wait for a connection when there is none. */
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { useTrackingStore } from "../src/store/trackingStore";
import { useTrackingSync } from "../src/store/trackingSync";
import { loadTrackingHistory } from "../src/services/trackingHistory";
import { pendingAccountStep } from "../src/services/authService";
import { UnsavedNotice } from "../src/components/track/UnsavedNotice";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;

const MEAL = {
  name: "Chicken adobo with rice",
  totalCal: 650,
  totalP: 40,
  totalC: 70,
  totalF: 20,
  items: [{ name: "Rice", portion: "1 cup", cal: 200, p: 4, c: 45, f: 0 }],
  oracleNotes: "Rough estimate",
};

/** Lets the background saves run. */
const settle = () =>
  act(async () => {
    for (let i = 0; i < 10; i += 1) await Promise.resolve();
  });

beforeEach(() => {
  backend.tables = {};
  backend.failing = {};
  backend.rpc = {};
  backend.userId = "user-1";
  useTrackingStore.getState().resetTracking();
});

describe("saving to the account", () => {
  it("writes a meal with its items, and deletes it again", async () => {
    const meal = useTrackingStore.getState().saveFoodMeal(MEAL);
    await settle();
    expect(backend.tables.food_logs).toEqual([
      expect.objectContaining({ id: meal.id, user_id: "user-1", name: MEAL.name, calories: 650, items: MEAL.items }),
    ]);
    expect(useTrackingSync.getState().pending).toHaveLength(0);

    useTrackingStore.getState().deleteFoodMeal(meal.id);
    await settle();
    expect(backend.tables.food_logs).toEqual([]);
  });

  it("keeps a save made offline, says so, and sends it on Retry in order", async () => {
    backend.failing.food_logs = "TypeError: Network request failed";
    const meal = useTrackingStore.getState().saveFoodMeal(MEAL);
    useTrackingStore.getState().deleteFoodMeal(meal.id);
    await settle();
    expect(useTrackingSync.getState().pending).toHaveLength(2);

    render(<UnsavedNotice />);
    expect(screen.getByText(/2 entries aren't saved yet\. You're offline/)).toBeTruthy();

    delete backend.failing.food_logs;
    fireEvent.press(screen.getByText("Retry"));
    await settle();
    // Saved, then deleted: nothing is left behind, and nothing waits.
    expect(backend.tables.food_logs).toEqual([]);
    expect(useTrackingSync.getState().pending).toHaveLength(0);
    expect(screen.queryByText("Retry")).toBeNull();
  });

  it("sends a run's route as GeoJSON and water as today's amount", async () => {
    useTrackingStore.getState().saveMoveActivity({
      sport: "run",
      title: "Run Session",
      durationSeconds: 600,
      distanceKm: 1.2,
      paceMinKm: "8:20",
      caloriesBurned: 90,
      routeCoords: [
        [14.55, 121.05],
        [14.56, 121.05],
      ],
    });
    useTrackingStore.getState().addHydration(0.5);
    await settle();
    expect(backend.tables.workouts_move?.[0]).toEqual(
      expect.objectContaining({
        sport: "run",
        type: "RUN",
        route_geojson: {
          type: "LineString",
          coordinates: [
            [121.05, 14.55],
            [121.05, 14.56],
          ],
        },
      }),
    );
    expect(backend.tables.hydration_logs?.[0]).toEqual(expect.objectContaining({ liters: 0.5 }));
  });
});

describe("loading from the account", () => {
  it("brings back runs, meals, water and body metrics: the member's own, not a coached client's", async () => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
    backend.tables = {
      workouts_lift: [
        // A client's workout, which a coach may read: never shown as the coach's own.
        {
          id: "client-lift",
          user_id: "client-9",
          title: "Client bench",
          duration_seconds: 600,
          exercises: {},
          created_at: new Date().toISOString(),
        },
      ],
      training_programs: [],
      workouts_move: [
        {
          id: "m1",
          user_id: "user-1",
          type: "RUN",
          sport: "run",
          title: "Morning run",
          duration_seconds: 1800,
          distance_km: 5.03,
          current_pace: "5:58",
          calories: 320,
          details: { avgSpeedKmH: 10 },
          route_geojson: {
            type: "LineString",
            coordinates: [
              [121.05, 14.55],
              [121.06, 14.55],
            ],
          },
          created_at: new Date().toISOString(),
        },
      ],
      food_logs: [
        {
          id: "f1",
          user_id: "user-1",
          name: "Lunch",
          calories: 650,
          protein: 40,
          carbs: 70,
          fat: 20,
          items: [],
          notes: null,
          created_at: new Date().toISOString(),
        },
      ],
      hydration_logs: [
        { user_id: "user-1", liters: 0.5, logged_date: today },
        { user_id: "user-1", liters: 1, logged_date: today },
        { user_id: "client-9", liters: 3, logged_date: today },
      ],
      profiles: [
        {
          id: "user-1",
          metrics: {
            age: 30,
            gender: "female",
            heightCm: 165,
            weightKg: 60,
            activityLevel: "moderate",
            goal: "maintenance",
            bmr: 1320,
            tdee: 2046,
            bmi: 22,
            targets: { calories: 2046, protein: 96, carbs: 250, fat: 57, hydration: 2.3 },
          },
        },
      ],
    };
    const history = await loadTrackingHistory();
    if (!history.ok) throw new Error(history.message);
    expect(history.data.moveActivities[0]).toEqual(
      expect.objectContaining({
        distanceKm: 5.03,
        avgSpeedKmH: 10,
        routeCoords: [
          [14.55, 121.05],
          [14.55, 121.06],
        ],
      }),
    );
    expect(history.data.hydrationToday).toBe(1.5);
    expect(history.data.liftSessions).toEqual([]);

    act(() => useTrackingStore.getState().loadHistory(history.data));
    const state = useTrackingStore.getState();
    expect(state.foodMeals.map((m) => m.name)).toEqual(["Lunch"]);
    expect(state.hasSetBiometrics).toBe(true);
    expect(state.dailyTargets.calories).toBe(2046);
  });

  it("treats a failed account check as unknown, not as a missing profile", async () => {
    backend.rpc.get_my_profile = () => ({ data: null, error: { message: "TypeError: Network request failed" } });
    backend.rpc.my_legal_acceptances = () => ({ data: [], error: null });
    expect(await pendingAccountStep()).toBe("unknown");
  });
});
