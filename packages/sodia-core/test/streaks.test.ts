import { describe, expect, it } from "vitest";
import { dayStreak } from "../src/streaks";

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).toISOString();
const today = new Date(2026, 11, 23, 9);

describe("day streak", () => {
  it("counts days in a row up to today, once per day", () => {
    expect(dayStreak([at(2026, 12, 23), at(2026, 12, 23, 18), at(2026, 12, 22), at(2026, 12, 21)], today)).toBe(3);
  });

  it("stays alive through today when the last session was yesterday", () => {
    expect(dayStreak([at(2026, 12, 22), at(2026, 12, 21)], today)).toBe(2);
  });

  it("ends after a full day off, and is 0 with no sessions", () => {
    expect(dayStreak([at(2026, 12, 21), at(2026, 12, 20)], today)).toBe(0);
    expect(dayStreak([], today)).toBe(0);
  });

  it("crosses month ends", () => {
    expect(dayStreak([at(2026, 12, 1), at(2026, 11, 30)], new Date(2026, 11, 1, 20))).toBe(2);
  });
});
