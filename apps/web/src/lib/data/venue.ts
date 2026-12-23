import "server-only";
import { createServerSupabase } from "../supabase/server";

export interface VenueProfile {
  name: string;
  address: string;
  hours: string;
  maxCapacity: number | null;
  courtHourlyPricePhp: number | null;
  amenities: string[];
  about: string;
  logoUrl: string | null;
  coverUrl: string | null;
  contactPhone: string;
  contactEmail: string;
  websiteUrl: string;
}

export async function loadVenueProfile(facilityId: string): Promise<VenueProfile> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("facilities")
    .select(
      "name, address, hours, about, max_capacity, court_hourly_price_php, amenities, logo_url, cover_url, contact_phone, contact_email, website_url",
    )
    .eq("id", facilityId)
    .single();
  if (error) throw new Error("Could not load the venue profile.", { cause: error });
  return {
    name: data.name,
    address: data.address,
    hours: data.hours ?? "",
    maxCapacity: data.max_capacity,
    courtHourlyPricePhp: data.court_hourly_price_php,
    amenities: data.amenities ?? [],
    about: data.about ?? "",
    logoUrl: data.logo_url,
    coverUrl: data.cover_url,
    contactPhone: data.contact_phone ?? "",
    contactEmail: data.contact_email ?? "",
    websiteUrl: data.website_url ?? "",
  };
}
