import * as Location from "expo-location";

/**
 * In a browser, positions arrive only while the page is on screen: browsers stop location for a page
 * whose screen is locked or that is in the background, and no web API changes that. So while a route
 * is recording, the screen is kept on (the Screen Wake Lock API: Chrome and Android, Safari on iOS 16.4+),
 * which keeps recording going with the phone in a pocket or on an armband.
 */
export interface RouteUpdates {
  background: boolean;
  stop: () => void;
}

type WakeLock = { release: () => Promise<void> };
type WakeLockNavigator = Navigator & { wakeLock?: { request: (type: "screen") => Promise<WakeLock> } };

/** Keeps the screen on until released; asked again when the page comes back, as browsers drop it then. */
function keepScreenOn(): () => void {
  const nav = (typeof navigator === "undefined" ? undefined : navigator) as WakeLockNavigator | undefined;
  if (!nav?.wakeLock || typeof document === "undefined") return () => undefined;
  let lock: WakeLock | null = null;
  let released = false;
  const acquire = () => {
    if (released || document.visibilityState !== "visible") return;
    nav.wakeLock
      ?.request("screen")
      .then((next) => {
        if (released) void next.release();
        else lock = next;
      })
      .catch(() => undefined);
  };
  acquire();
  document.addEventListener("visibilitychange", acquire);
  return () => {
    released = true;
    document.removeEventListener("visibilitychange", acquire);
    void lock?.release().catch(() => undefined);
    lock = null;
  };
}

export async function startRouteUpdates(
  onLocations: (locations: Location.LocationObject[]) => void,
): Promise<RouteUpdates> {
  const subscription = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 1 },
    (loc) => onLocations([loc]),
  );
  const releaseScreen = keepScreenOn();
  return {
    background: false,
    stop: () => {
      subscription.remove();
      releaseScreen();
    },
  };
}
