import { Appearance, Platform } from "react-native";
import { reloadAppAsync } from "expo";
import * as SecureStore from "../lib/secureStorage";

/** Light, Dark, or follow the phone ("system"). */
export type ThemePreference = "system" | "light" | "dark";
/** Classic: the coral-pink look. Liquid: Pearl in Light, Prism in Dark (liquid-metal accents). */
export type ThemeFinish = "classic" | "liquid";

export const THEME_KEY = "sodia.theme";
export const FINISH_KEY = "sodia.finish";

const read = (key: string): string | null => {
  try {
    return SecureStore.getItem(key);
  } catch {
    return null;
  }
};

/**
 * The mode and finish saved on this device, read at once so the first screen already has them.
 * A choice saved before the two were separate ("prism", "pearl") becomes Dark or Light with Liquid.
 */
export function savedChoice(): { preference: ThemePreference; finish: ThemeFinish } {
  const theme = read(THEME_KEY);
  if (theme === "prism") return { preference: "dark", finish: "liquid" };
  if (theme === "pearl") return { preference: "light", finish: "liquid" };
  const preference = theme === "light" || theme === "dark" ? theme : "system";
  return { preference, finish: read(FINISH_KEY) === "liquid" ? "liquid" : "classic" };
}

const phoneIsDark = () => Appearance.getColorScheme() === "dark";

/** Which liquid-metal theme a choice gives: Prism in Dark, Pearl in Light, none with Classic. */
export function metalFor(preference: ThemePreference, finish: ThemeFinish): "prism" | "pearl" | null {
  if (finish !== "liquid") return null;
  const dark = preference === "dark" || (preference === "system" && phoneIsDark());
  return dark ? "prism" : "pearl";
}

const start = savedChoice();
/** The liquid-metal theme this session runs in, if any. Its buttons and rings are set when the app starts. */
export const METAL_THEME = metalFor(start.preference, start.finish);
/** True in Prism or Pearl: liquid metal on the + button, the pass card and the rings. */
export const METAL_ACTIVE = METAL_THEME !== null;
/** True in Pearl, the light one: pearl glass and dark lettering instead of chrome and white. */
export const PEARL_ACTIVE = METAL_THEME === "pearl";

/** Starts the app again, so a switch into, out of or between Prism and Pearl reaches every screen. */
export function restartForTheme(): void {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined") window.location.reload();
    return;
  }
  void reloadAppAsync("Applying the theme");
}
