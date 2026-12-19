import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";

/**
 * Location updates for a recorded activity. With "Always" location access the phone keeps sending
 * positions while the screen is locked or another app is open (a background task, shown on Android
 * as a "Recording your activity" notification). Without it, updates arrive only while the app is on
 * screen.
 */
export const ROUTE_TASK = "getphysical-route-recording";

type Sink = (locations: Location.LocationObject[]) => void;
let sink: Sink | null = null;

// The task must be defined when the app's code first loads, so the root layout imports this file.
TaskManager.defineTask<{ locations?: Location.LocationObject[] }>(ROUTE_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  sink?.(data.locations);
});

export interface RouteUpdates {
  /** True when recording carries on with the screen locked. */
  background: boolean;
  stop: () => void;
}

const UPDATE_OPTIONS = {
  accuracy: Location.Accuracy.BestForNavigation,
  timeInterval: 1000,
  distanceInterval: 1,
} as const;

/** Asks once for "Always" access; after a refusal the phone's settings are the only way to grant it. */
async function hasBackgroundAccess(): Promise<boolean> {
  const current = await Location.getBackgroundPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Location.requestBackgroundPermissionsAsync();
  return asked.granted;
}

async function stopTask() {
  if (await Location.hasStartedLocationUpdatesAsync(ROUTE_TASK)) {
    await Location.stopLocationUpdatesAsync(ROUTE_TASK);
  }
}

export async function startRouteUpdates(onLocations: Sink): Promise<RouteUpdates> {
  const background = (await TaskManager.isAvailableAsync()) && (await hasBackgroundAccess().catch(() => false));
  if (background) {
    sink = onLocations;
    await stopTask();
    await Location.startLocationUpdatesAsync(ROUTE_TASK, {
      ...UPDATE_OPTIONS,
      activityType: Location.ActivityType.Fitness,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: "Recording your activity",
        notificationBody: "GetPhysical is mapping your route.",
        notificationColor: "#D0007A",
      },
    });
    return {
      background: true,
      stop: () => {
        if (sink === onLocations) sink = null;
        void stopTask().catch(() => undefined);
      },
    };
  }

  const subscription = await Location.watchPositionAsync(UPDATE_OPTIONS, (loc) => onLocations([loc]));
  return { background: false, stop: () => subscription.remove() };
}
