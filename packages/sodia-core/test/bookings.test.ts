import { describe, expect, it } from "vitest";
import { courtAvailabilitySchema, courtPrice, freeCourtStarts, manilaDays } from "../src/bookings";

describe("court booking helpers", () => {
  const day = "2026-12-20";
  const morning = new Date("2026-12-19T00:00:00Z");

  it("offers half-hour starts that fit before the last hour and skip taken times", () => {
    const starts = freeCourtStarts(
      day,
      [{ starts_at: `${day}T08:00:00+08:00`, ends_at: `${day}T09:30:00+08:00` }],
      60,
      morning,
      6,
      12,
    );
    expect(starts).toEqual([
      `${day}T06:00:00+08:00`,
      `${day}T06:30:00+08:00`,
      `${day}T07:00:00+08:00`,
      `${day}T09:30:00+08:00`,
      `${day}T10:00:00+08:00`,
      `${day}T10:30:00+08:00`,
      `${day}T11:00:00+08:00`,
    ]);
  });

  it("does not offer times that have already passed", () => {
    const now = new Date(`${day}T10:15:00+08:00`);
    expect(freeCourtStarts(day, [], 60, now, 6, 12)).toEqual([`${day}T10:30:00+08:00`, `${day}T11:00:00+08:00`]);
  });

  it("prices like the database: each minute at the peak rate inside peak hours, the rest at the normal rate", () => {
    const court = { rate_php: 400, peak_rate_php: 600 };
    const peak = { start: 17, end: 21 };
    expect(courtPrice(court, `${day}T09:00:00+08:00`, 90, peak)).toBe(600);
    expect(courtPrice(court, `${day}T18:00:00+08:00`, 60, peak)).toBe(600);
    expect(courtPrice({ rate_php: null, peak_rate_php: null }, `${day}T09:00:00+08:00`, 60, peak)).toBeNull();
    // 4–6 PM with peak from 5 PM: an hour at each rate, as the database charges it.
    expect(courtPrice(court, `${day}T16:00:00+08:00`, 120, peak)).toBe(1000);
    // 8:30–9:30 PM with peak until 9 PM: half an hour of each.
    expect(courtPrice(court, `${day}T20:30:00+08:00`, 60, peak)).toBe(500);
  });

  it("counts days in Philippine time", () => {
    expect(manilaDays(new Date("2026-12-19T17:00:00Z"), 2)).toEqual(["2026-12-20", "2026-12-21"]);
  });

  it("reads a closed and an open answer from court_availability", () => {
    expect(courtAvailabilitySchema.parse({ open: false, courts: [] }).open).toBe(false);
    const open = courtAvailabilitySchema.parse({
      open: true,
      day,
      peak_start_hour: null,
      peak_end_hour: null,
      limits: { max_days_ahead: 30, min_minutes: 30, max_minutes: 180, max_upcoming: 3 },
      courts: [
        {
          id: "11111111-1111-4111-8111-111111111111",
          name: "Court 1",
          sport: "Badminton",
          parent_id: null,
          rate_php: 300,
          peak_rate_php: null,
          taken: [],
        },
      ],
    });
    expect(open.open && open.courts[0]?.name).toBe("Court 1");
  });
});
