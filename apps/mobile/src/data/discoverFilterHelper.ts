import type { FacilityRow } from "sodia-core";
import { venueOpenNow } from "../lib/venueDisplay";
import { getFacilityPrimaryCategory, type DiscoverFilterState } from "./discoverData";

interface FilterResult {
  filteredFacilities: FacilityRow[];
}

export function filterDiscoverItems(
  allFacilities: FacilityRow[],
  searchQuery: string,
  filters: DiscoverFilterState,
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

  return { filteredFacilities };
}
