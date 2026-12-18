/** Discover shows only what it knows: real distances, real opening hours, and every kind of place. */
import type { FacilityRow } from "sodia-core";
import { isOpenAt, venueDistanceLabel, venueOpenNow } from "../src/lib/venueDisplay";
import { DEFAULT_BGC_COORDS } from "../src/services/locationService";
import { filterDiscoverItems } from "../src/data/discoverFilterHelper";
import { INITIAL_DISCOVER_FILTERS } from "../src/data/discoverData";

/** 2026-12-18 at hh:mm in Manila (UTC+8). */
const manila = (hh: number, mm = 0) => new Date(Date.UTC(2026, 11, 18, hh - 8, mm));

function venue(overrides: Partial<FacilityRow>): FacilityRow {
  return {
    id: "fac_x",
    name: "Iron Gym",
    category: "Gym",
    business_kind: "GYM",
    registry_type: "COMMERCIAL",
    address: "Makati",
    amenities: [],
    lat: 14.55,
    lng: 121.02,
    hours: null,
    is_open: true,
    ...overrides,
  } as FacilityRow;
}

describe("opening hours", () => {
  it("reads one daily range in Philippine time", () => {
    expect(isOpenAt("6 AM - 10 PM", manila(7))).toBe(true);
    expect(isOpenAt("6 AM - 10 PM", manila(23))).toBe(false);
    expect(isOpenAt("06:00–22:00", manila(5, 59))).toBe(false);
    expect(isOpenAt("6:30am to 9:00pm", manila(6, 30))).toBe(true);
    expect(isOpenAt("6 PM - 2 AM", manila(1))).toBe(true);
    expect(isOpenAt("24/7", manila(3))).toBe(true);
  });

  it("falls back to the venue's own switch when the hours can't be read", () => {
    expect(isOpenAt("Mon–Fri 6AM–10PM; Sat 8AM–5PM", manila(7))).toBeNull();
    expect(venueOpenNow(venue({ hours: "By appointment" }), manila(3))).toBe(true);
    expect(venueOpenNow(venue({ hours: "By appointment", is_open: false }), manila(12))).toBe(false);
    expect(venueOpenNow(venue({ hours: "6 AM - 10 PM" }), manila(23))).toBe(false);
  });
});

describe("distances", () => {
  it("are not measured from the map centre when location is off", () => {
    expect(venueDistanceLabel(venue({}), DEFAULT_BGC_COORDS)).toBeNull();
    expect(venueDistanceLabel(venue({}), { latitude: 14.56, longitude: 121.02 })).toMatch(/km/);
  });
});

describe("filters", () => {
  const all = [
    venue({ id: "gym", name: "Iron Gym" }),
    venue({
      id: "club",
      name: "Smash Club",
      category: "Pickleball",
      business_kind: "CLUB",
      registry_type: "COMMUNITY",
    }),
    venue({ id: "coach", name: "Coach Kai", category: "Strength", business_kind: "COACH", lat: null, lng: null }),
  ];
  const ids = (category: "All" | "Coaches" | "Community Clubs") =>
    filterDiscoverItems(all, "", { ...INITIAL_DISCOVER_FILTERS, category }).filteredFacilities.map((f) => f.id);

  it("show clubs and coaches under their own filters, and places under All", () => {
    expect(ids("Community Clubs")).toEqual(["club"]);
    expect(ids("Coaches")).toEqual(["coach"]);
    expect(ids("All")).toEqual(["gym", "club"]);
  });
});
