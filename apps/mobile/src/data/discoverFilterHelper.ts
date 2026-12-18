import type { FacilityRow } from "sodia-core";
import { venueOpenNow } from "../lib/venueDisplay";
import {
  getFacilityPrimaryCategory,
  type DiscoverFilterState,
  type DiscoverCoach,
  type DiscoverCommunityClub,
} from "./discoverData";

interface FilterResult {
  filteredFacilities: FacilityRow[];
  filteredCoaches: DiscoverCoach[];
  filteredClubs: DiscoverCommunityClub[];
}

export function filterDiscoverItems(
  allFacilities: FacilityRow[],
  searchQuery: string,
  filters: DiscoverFilterState,
  /** Coaches and clubs to list beside the venues. None are published in the app yet. */
  allCoaches: readonly DiscoverCoach[] = [],
  allClubs: readonly DiscoverCommunityClub[] = [],
): FilterResult {
  const q = searchQuery.trim().toLowerCase();
  const { category, sport, priceRange, openNowOnly } = filters;

  const matchesQuery = (text: string) => !q || text.toLowerCase().includes(q);

  // 1. Filter Facilities
  const filteredFacilities = allFacilities.filter((f) => {
    const primaryCat = getFacilityPrimaryCategory(f);
    // Coaches are found under their own filter; "All" shows places to go.
    if (category === "All" && primaryCat === "Coaches") return false;
    if (category !== "All" && primaryCat !== category) return false;
    if (openNowOnly && !venueOpenNow(f)) return false;

    // A venue without a headline price is only listed when no price range is chosen.
    const price = f.day_pass_price_php ?? f.court_hourly_price_php;
    if (priceRange !== "all" && price == null) return false;
    if (priceRange === "under_300" && price != null && price > 300) return false;
    if (priceRange === "300_600" && price != null && (price < 300 || price > 600)) return false;
    if (priceRange === "above_600" && price != null && price < 600) return false;

    if (sport !== "All") {
      const textToSearch = `${f.name} ${f.category} ${(f.amenities ?? []).join(" ")}`.toLowerCase();
      if (!textToSearch.includes(sport.toLowerCase())) return false;
    }

    const fullText = `${f.name} ${f.category} ${f.address} ${(f.amenities ?? []).join(" ")}`;
    return matchesQuery(fullText);
  });

  // 2. Filter Coaches
  const filteredCoaches = allCoaches.filter((c) => {
    if (category !== "All" && category !== "Coaches") return false;
    if (priceRange === "under_300") return false;

    if (sport !== "All") {
      const text = `${c.name} ${c.specialty} ${c.sports.join(" ")}`.toLowerCase();
      if (!text.includes(sport.toLowerCase())) return false;
    }

    const fullText = `${c.name} ${c.title} ${c.specialty} ${c.address} ${c.sports.join(" ")}`;
    return matchesQuery(fullText);
  });

  // 3. Filter Clubs
  const filteredClubs = allClubs.filter((cl) => {
    if (category !== "All" && category !== "Community Clubs") return false;
    if (priceRange === "300_600" && cl.dropInFeePhp > 600) return false;
    if (priceRange === "above_600" && cl.dropInFeePhp < 600) return false;

    if (sport !== "All") {
      const text = `${cl.name} ${cl.category} ${cl.sport} ${cl.sports.join(" ")}`.toLowerCase();
      if (!text.includes(sport.toLowerCase())) return false;
    }

    const fullText = `${cl.name} ${cl.category} ${cl.sport} ${cl.address} ${cl.meetingPoint}`;
    return matchesQuery(fullText);
  });

  return { filteredFacilities, filteredCoaches, filteredClubs };
}
