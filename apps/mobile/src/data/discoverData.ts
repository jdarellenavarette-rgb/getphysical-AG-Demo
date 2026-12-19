import type { FacilityRow } from "sodia-core";

export type DiscoverCategory =
  "All" | "Gyms" | "Pilates Studios" | "Sports Facilities" | "Coaches" | "Community Clubs" | "People";

export interface DiscoverFilterState {
  category: DiscoverCategory;
  sport: string; // 'All' or specific sport
  priceRange: "all" | "under_300" | "300_600" | "above_600";
  openNowOnly: boolean;
}

export const INITIAL_DISCOVER_FILTERS: DiscoverFilterState = {
  category: "All",
  sport: "All",
  priceRange: "all",
  openNowOnly: false,
};

// Helper to determine venue category classification
export function getFacilityPrimaryCategory(
  facility: FacilityRow,
): "Gyms" | "Pilates Studios" | "Sports Facilities" | "Coaches" | "Community Clubs" {
  if (facility.business_kind === "COACH") return "Coaches";
  if (facility.business_kind === "CLUB" || facility.registry_type === "COMMUNITY") return "Community Clubs";
  const cat = facility.category.toLowerCase();
  const name = facility.name.toLowerCase();
  if (cat.includes("pilates") || name.includes("pilates") || cat.includes("reformer") || cat.includes("lagree")) {
    return "Pilates Studios";
  }
  if (
    cat.includes("racket") ||
    cat.includes("court") ||
    cat.includes("badminton") ||
    cat.includes("aquatic") ||
    cat.includes("pool") ||
    cat.includes("boulder") ||
    cat.includes("climb") ||
    cat.includes("turf") ||
    cat.includes("football")
  ) {
    return "Sports Facilities";
  }
  return "Gyms";
}
