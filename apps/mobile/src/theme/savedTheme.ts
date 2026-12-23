import { Platform } from "react-native";
import { reloadAppAsync } from "expo";
import * as SecureStore from "../lib/secureStorage";

/** "system" follows the phone; Prism (dark) and Pearl (light) have liquid-metal accents. */
export type ThemePreference = "system" | "light" | "dark" | "prism" | "pearl";

export const THEME_KEY = "sodia.theme";

const isPreference = (value: string | null): value is ThemePreference =>
  value === "system" || value === "light" || value === "dark" || value === "prism" || value === "pearl";

/** The theme saved on this device, read at once so the first screen already has it. */
export function savedPreference(): ThemePreference {
  try {
    const value = SecureStore.getItem(THEME_KEY);
    return isPreference(value) ? value : "system";
  } catch {
    return "system";
  }
}

/** The liquid-metal theme this session runs in, if any. Its buttons and rings are set when the app starts. */
export const METAL_THEME: "prism" | "pearl" | null = ((p) => (p === "prism" || p === "pearl" ? p : null))(
  savedPreference(),
);
/** True in Prism or Pearl: liquid metal on the + button, the pass card and the rings. */
export const METAL_ACTIVE = METAL_THEME !== null;
/** True in Pearl, the light one: pearl glass and dark lettering instead of chrome and white. */
export const PEARL_ACTIVE = METAL_THEME === "pearl";

/** Starts the app again, so a switch into or out of Prism reaches every screen. */
export function restartForTheme(): void {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined") window.location.reload();
    return;
  }
  void reloadAppAsync("Applying the theme");
}
