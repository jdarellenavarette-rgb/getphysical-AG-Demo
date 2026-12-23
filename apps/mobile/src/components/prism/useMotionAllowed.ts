import { useEffect, useState } from "react";
import { AccessibilityInfo, AppState } from "react-native";

/** Motion is off with Reduce motion on, and while the app is in the background. */
export function useMotionAllowed(): boolean {
  const [reduced, setReduced] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState !== "background");
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const motion = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    const app = AppState.addEventListener("change", (state) => setForeground(state === "active"));
    return () => {
      motion.remove();
      app.remove();
    };
  }, []);
  return !reduced && foreground;
}
