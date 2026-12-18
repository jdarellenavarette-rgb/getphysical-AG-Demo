import * as Location from "expo-location";

export interface UserCoordinates {
  latitude: number;
  longitude: number;
  isSimulated?: boolean;
  addressLabel?: string;
}

// Where the map is centred when your location is off (BGC, Metro Manila). Marked simulated, so no
// distance is ever measured from it as if you were there.
export const DEFAULT_BGC_COORDS: UserCoordinates = {
  latitude: 14.5492,
  longitude: 121.0487,
  isSimulated: true,
  addressLabel: "Metro Manila",
};

export async function requestAndFetchUserLocation(): Promise<UserCoordinates> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      return DEFAULT_BGC_COORDS;
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    let addressLabel = "Current Location";
    try {
      const rev = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      if (rev.length > 0 && rev[0]) {
        const item = rev[0];
        addressLabel = item.district || item.city || item.street || "Current Location";
      }
    } catch {
      // Ignore geocode error
    }

    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      isSimulated: false,
      addressLabel,
    };
  } catch (err) {
    console.warn("Location fetch fallback to BGC:", err);
    return DEFAULT_BGC_COORDS;
  }
}

/**
 * Great-circle distance between two GPS points in kilometers (Haversine formula).
 */
export function calculateHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  return Math.round(haversineKm(lat1, lon1, lat2, lon2) * 10) / 10;
}

/** The exact distance, unrounded: for adding up a route a few metres at a time. */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatWalkingEta(distanceKm: number): string {
  const mins = Math.max(1, Math.round(distanceKm * 12));
  if (mins < 60) return `${mins} min walk`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hours}h ${rem}m walk`;
}
