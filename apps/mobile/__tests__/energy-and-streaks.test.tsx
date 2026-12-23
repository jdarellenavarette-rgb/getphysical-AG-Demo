/** Calories and streaks in brand coral: the Journey screen counts a day streak from what was logged. */
import React from "react";
import { render, screen } from "@testing-library/react-native";
import { JourneyView } from "../src/components/track/JourneyView";
import { useTrackingStore } from "../src/store/trackingStore";
import { darkTheme, useThemeStore } from "../src/theme/theme";

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
};
const lift = (id: string, date: string) => ({
  id,
  title: "Push day",
  date,
  durationSeconds: 1800,
  exercises: [],
  totalVolumeKg: 0,
  totalSets: 0,
});

beforeEach(() => {
  useThemeStore.setState({ colors: darkTheme });
  useTrackingStore.setState({ liftSessions: [], moveActivities: [] });
});

it("shows a coral day streak once workouts run on consecutive days", () => {
  useTrackingStore.setState({ liftSessions: [lift("a", daysAgo(0)), lift("b", daysAgo(1)), lift("c", daysAgo(2))] });
  render(<JourneyView />);
  const badge = screen.getByLabelText("3-day streak");
  expect(badge).toBeTruthy();
  expect(screen.getByText("3-day streak")).toHaveStyle({ color: darkTheme.energy });
});

it("shows no streak after a full day off", () => {
  useTrackingStore.setState({ liftSessions: [lift("a", daysAgo(2)), lift("b", daysAgo(3))] });
  render(<JourneyView />);
  expect(screen.queryByText(/day streak/)).toBeNull();
});
