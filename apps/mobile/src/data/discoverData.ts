import type { FacilityRow } from "sodia-core";

export type DiscoverCategory = "All" | "Gyms" | "Pilates Studios" | "Sports Facilities" | "Coaches" | "Community Clubs";

export interface DiscoverCoach {
  id: string;
  name: string;
  roleType: "coach";
  title: string;
  specialty:
    "Strength & Conditioning" | "Pilates & Mobility" | "Racket Sports" | "Hyrox & Endurance" | "Boxing & Combat";
  sports: string[];
  avatar: string;
  rating: number;
  reviewCount: number;
  hourlyRatePhp: number;
  homeFacilityId: string;
  homeFacilityName: string;
  address: string;
  lat: number;
  lng: number;
  bio: string;
  schedule: string;
  experienceYears: number;
  credentials: string[];
}

export interface DiscoverCommunityClub {
  id: string;
  name: string;
  roleType: "community_club";
  category: "Running Crew" | "Cycling Peloton" | "Basketball Guild" | "Volleyball Collective" | "Racket Club";
  sport: string;
  sports: string[];
  coverImage: string;
  avatar: string;
  memberCount: number;
  meetingPoint: string;
  address: string;
  lat: number;
  lng: number;
  schedule: string;
  dropInFeePhp: number;
  paceOrLevel: string;
  description: string;
  organizer: string;
}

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
