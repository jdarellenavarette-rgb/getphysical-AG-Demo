/** Track opens on Today: calories against the goal, the day's figures, and Lift | Move to start. */
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { TrackHub } from "../src/components/track/TrackHub";
import { useTrackingStore } from "../src/store/trackingStore";

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const now = new Date().toISOString();
const wrap = () =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <TrackHub />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  useTrackingStore.setState({
    foodMeals: [
      { id: "m1", name: "Breakfast", date: now, totalCal: 640, totalP: 42, totalC: 60, totalF: 20, items: [] },
      { id: "m2", name: "Lunch", date: now, totalCal: 900, totalP: 55, totalC: 90, totalF: 30, items: [] },
    ],
    moveActivities: [],
    liftSessions: [],
    dailyTargets: { calories: 2400, protein: 150, carbs: 250, fat: 65, hydration: 2.5 },
  });
});

it("shows today's calories against the goal, and protein", () => {
  wrap();
  expect(screen.getByText("Today")).toBeTruthy();
  expect(screen.getByText("1,540")).toBeTruthy();
  expect(screen.getByText("of 2,400 kcal")).toBeTruthy();
  expect(screen.getByText("97 g")).toBeTruthy();
  expect(screen.getByText("of 150 g")).toBeTruthy();
});

it("Lift and Move open their trackers, and back returns to Today", () => {
  wrap();
  fireEvent.press(screen.getByLabelText("Lift"));
  expect(screen.getByLabelText("Back to today")).toBeTruthy();
  expect(screen.queryByText("of 2,400 kcal")).toBeNull();
  fireEvent.press(screen.getByLabelText("Back to today"));
  fireEvent.press(screen.getByLabelText("Move"));
  expect(screen.getByText("Move")).toBeTruthy();
  fireEvent.press(screen.getByLabelText("Back to today"));
  fireEvent.press(screen.getByText("Log a meal"));
  expect(screen.getByText("Food")).toBeTruthy();
  fireEvent.press(screen.getByLabelText("Back to today"));
  fireEvent.press(screen.getByText("Your journey"));
  expect(screen.getAllByText("Your journey").length).toBeGreaterThan(0);
});

it("tapping the ring opens the daily goal", () => {
  wrap();
  fireEvent.press(screen.getByLabelText(/calories eaten today/));
  expect(screen.getAllByText(/goal|Goal|target|Target/).length).toBeGreaterThan(0);
});
