import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Elapsed seconds while `running`, measured from the clock rather than counted tick by tick, so time
 * spent with the screen locked (when the phone pauses the app's timers) is still counted.
 */
export function useStopwatch(running: boolean) {
  const [seconds, setSeconds] = useState(0);
  const banked = useRef(0);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    startedAt.current = Date.now();
    const read = () => banked.current + Math.floor((Date.now() - (startedAt.current ?? Date.now())) / 1000);
    const timer = setInterval(() => setSeconds(read()), 1000);
    return () => {
      clearInterval(timer);
      banked.current = read();
      startedAt.current = null;
      setSeconds(banked.current);
    };
  }, [running]);

  const reset = useCallback(() => {
    banked.current = 0;
    startedAt.current = running ? Date.now() : null;
    setSeconds(0);
  }, [running]);

  return { seconds, reset };
}

export const formatDuration = (sec: number) =>
  `${Math.floor(sec / 60)
    .toString()
    .padStart(2, "0")}:${(sec % 60).toString().padStart(2, "0")}`;

/** Minutes per km as "m:ss", or "-:--" until there is enough distance to say. */
export function formatPace(seconds: number, distanceKm: number): string {
  if (distanceKm < 0.01 || seconds === 0) return "-:--";
  const totalPaceSec = Math.round(seconds / distanceKm);
  if (totalPaceSec > 3599) return "-:--";
  return `${Math.floor(totalPaceSec / 60)}:${(totalPaceSec % 60).toString().padStart(2, "0")}`;
}
