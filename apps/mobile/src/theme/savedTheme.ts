import { Platform } from "react-native";
import { reloadAppAsync } from "expo";
import * as SecureStore from "../lib/secureStorage";

/** "system" follows the phone; Prism is the dark theme with liquid-metal accents. */
export type ThemePreference = "system" | "light" | "dark" | "prism";

export const THEME_KEY = "sodia.theme";

const isPreference = (value: string | null): value is ThemePreference =>
  value === "system" || value === "light" || value === "dark" || value === "prism";

/** The theme saved on this device, read at once so the first screen already has it. */
export function savedPreference(): ThemePreference {
  try {
    const value = SecureStore.getItem(THEME_KEY);
    return isPreference(value) ? value : "system";
  } catch {
    return "system";
  }
}

/** True when this session runs in Prism. Prism's buttons and rings are set when the app starts. */
export const PRISM_ACTIVE = savedPreference() === "prism";

/** Starts the app again, so a switch into or out of Prism reaches every screen. */
export function restartForTheme(): void {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined") window.location.reload();
    return;
  }
  void reloadAppAsync("Applying the Prism theme");
}
