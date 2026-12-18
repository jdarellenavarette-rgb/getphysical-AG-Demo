import { useCallback, useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import { requestAndFetchUserLocation, DEFAULT_BGC_COORDS, calculateHaversineKm } from "../services/locationService";

type Point = [number, number];

/** Readings less accurate than this (metres) are ignored, so standing indoors adds no distance. */
const MAX_ACCURACY_M = 40;
/** Movement smaller than this (km) is GPS jitter, not progress. */
const MIN_STEP_KM = 0.0025;

/**
 * The route and distance of an activity from the phone's GPS while `recording` is on.
 * Until the phone reports a real position, the map centre is only a placeholder and no distance is
 * ever counted from it; the route starts at the first real reading.
 */
export function useGpsRoute(recording: boolean) {
  const placeholder: Point = [DEFAULT_BGC_COORDS.latitude, DEFAULT_BGC_COORDS.longitude];
  const [distanceKm, setDistanceKm] = useState(0);
  const [currentCoords, setCurrentCoords] = useState<Point>(placeholder);
  const [route, setRoute] = useState<Point[]>([placeholder]);
  const currentRef = useRef<Point>(placeholder);
  const hasRealFixRef = useRef(false);

  const moveTo = useCallback((point: Point) => {
    currentRef.current = point;
    setCurrentCoords(point);
  }, []);

  useEffect(() => {
    let active = true;
    void requestAndFetchUserLocation().then((loc) => {
      if (!active || hasRealFixRef.current) return;
      hasRealFixRef.current = !loc.isSimulated;
      const start: Point = [loc.latitude, loc.longitude];
      moveTo(start);
      setRoute([start]);
    });
    return () => {
      active = false;
    };
  }, [moveTo]);

  useEffect(() => {
    if (!recording) return;
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 1 },
      (loc) => {
        if (loc.coords.accuracy && loc.coords.accuracy > MAX_ACCURACY_M) return;
        const point: Point = [loc.coords.latitude, loc.coords.longitude];
        // The first real reading is where the route starts, not a jump from the placeholder.
        if (!hasRealFixRef.current) {
          hasRealFixRef.current = true;
          moveTo(point);
          setRoute([point]);
          return;
        }
        const last = currentRef.current;
        const movedKm = calculateHaversineKm(last[0], last[1], point[0], point[1]);
        if (movedKm < MIN_STEP_KM) return;
        moveTo(point);
        setRoute((prev) => [...prev, point]);
        // Keep the full sum; it is rounded only for display.
        setDistanceKm((d) => d + movedKm);
      },
    )
      .then((sub) => {
        if (cancelled) sub.remove();
        else subscription = sub;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [recording, moveTo]);

  /** A fresh activity from where you are now. */
  const resetRoute = useCallback(() => {
    setDistanceKm(0);
    setRoute([currentRef.current]);
  }, []);

  return { distanceKm, currentCoords, route, resetRoute };
}
