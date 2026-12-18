import * as Location from "expo-location";

/** In a browser, positions arrive only while the page is open; there is no background recording. */
export interface RouteUpdates {
  background: boolean;
  stop: () => void;
}

export async function startRouteUpdates(
  onLocations: (locations: Location.LocationObject[]) => void,
): Promise<RouteUpdates> {
  const subscription = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 1 },
    (loc) => onLocations([loc]),
  );
  return { background: false, stop: () => subscription.remove() };
}
