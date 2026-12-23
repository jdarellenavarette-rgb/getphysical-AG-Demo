import { useEffect } from "react";
import { AppState } from "react-native";
import { touchActivity } from "../services/presenceService";

/** While the app is open and signed in, lets the people you chat with see you're active (if you show it). */
export function useActivityHeartbeat(signedIn: boolean): void {
  useEffect(() => {
    if (!signedIn) return;
    const beat = () => {
      if (AppState.currentState === "active") void touchActivity();
    };
    beat();
    const timer = setInterval(beat, 60_000);
    const sub = AppState.addEventListener("change", (state) => state === "active" && beat());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [signedIn]);
}
