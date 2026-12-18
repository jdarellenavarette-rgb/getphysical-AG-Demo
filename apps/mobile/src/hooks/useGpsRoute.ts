import { useCallback, useEffect, useRef, useState } from "react";
import type * as Location from "expo-location";
import { requestAndFetchUserLocation, DEFAULT_BGC_COORDS, haversineKm } from "../services/locationService";
import { startRouteUpdates, type RouteUpdates } from "../services/routeUpdates";

type Point = [number, number];

/** Readings less accurate than this (metres) are ignored, so standing indoors adds no distance. */
const MAX_ACCURACY_M = 40;
/** Movement smaller than this (km) is GPS jitter, not progress. */
const MIN_STEP_KM = 0.0025;

/** Whether recording carries on with the screen locked: unknown until recording first starts. */
export type BackgroundRecording = "unknown" | "on" | "off";

/**
 * The route and distance of an activity from the phone's GPS while `recording` is on.
 * Until the phone reports a real position, the map centre is only a placeholder and no distance is
 * ever counted from it; the route starts at the first real reading. Readings that arrive in a batch
 * (as they do after the screen was locked) are applied in the order they were taken.
 */
export function useGpsRoute(recording: boolean) {
  const placeholder: Point = [DEFAULT_BGC_COORDS.latitude, DEFAULT_BGC_COORDS.longitude];
  const [distanceKm, setDistanceKm] = useState(0);
  const [currentCoords, setCurrentCoords] = useState<Point>(placeholder);
  const [route, setRoute] = useState<Point[]>([placeholder]);
  const [background, setBackground] = useState<BackgroundRecording>("unknown");
  const currentRef = useRef<Point>(placeholder);
  const hasRealFixRef = useRef(false);
  /** The next reading starts a stretch of recording (Start or Resume): distance counts from there. */
  const freshStretchRef = useRef(true);
  /** Whether this activity has recorded any position yet; until then the route is only where you stand. */
  const startedRef = useRef(false);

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

  const applyReadings = useCallback(
    (locations: Location.LocationObject[]) => {
      const sorted = [...locations].sort((a, b) => a.timestamp - b.timestamp);
      const added: Point[] = [];
      let addedKm = 0;
      for (const loc of sorted) {
        if (loc.coords.accuracy && loc.coords.accuracy > MAX_ACCURACY_M) continue;
        const point: Point = [loc.coords.latitude, loc.coords.longitude];
        // The first real reading is where the route starts, not a jump from the placeholder.
        if (!hasRealFixRef.current) {
          hasRealFixRef.current = true;
          freshStretchRef.current = false;
          startedRef.current = true;
          currentRef.current = point;
          setRoute([point]);
          continue;
        }
        // After Start or Resume, ground covered while not recording is not part of the activity.
        if (freshStretchRef.current) {
          freshStretchRef.current = false;
          currentRef.current = point;
          if (startedRef.current) added.push(point);
          else {
            // The activity begins here, not where the app was opened.
            startedRef.current = true;
            setRoute([point]);
          }
          continue;
        }
        const last = currentRef.current;
        const movedKm = haversineKm(last[0], last[1], point[0], point[1]);
        if (movedKm < MIN_STEP_KM) continue;
        currentRef.current = point;
        added.push(point);
        addedKm += movedKm;
      }
      moveTo(currentRef.current);
      if (added.length === 0) return;
      setRoute((prev) => [...prev, ...added]);
      // Keep the full sum; it is rounded only for display.
      setDistanceKm((d) => d + addedKm);
    },
    [moveTo],
  );

  useEffect(() => {
    if (!recording) return;
    freshStretchRef.current = true;
    let updates: RouteUpdates | null = null;
    let cancelled = false;
    startRouteUpdates(applyReadings)
      .then((started) => {
        if (cancelled) {
          started.stop();
          return;
        }
        updates = started;
        setBackground(started.background ? "on" : "off");
      })
      .catch(() => setBackground("off"));
    return () => {
      cancelled = true;
      updates?.stop();
    };
  }, [recording, applyReadings]);

  /** A fresh activity from where you are now. */
  const resetRoute = useCallback(() => {
    setDistanceKm(0);
    setRoute([currentRef.current]);
    freshStretchRef.current = true;
    startedRef.current = false;
  }, []);

  return { distanceKm, currentCoords, route, resetRoute, background };
}
