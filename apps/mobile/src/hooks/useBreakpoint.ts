import { Platform, useWindowDimensions } from "react-native";

export type Breakpoint = "phone" | "tablet" | "desktop";

/** Tablet from 768 pixels wide, desktop from 1200: the same steps as the big social apps on the web. */
export const TABLET_MIN = 768;
export const DESKTOP_MIN = 1200;

export function breakpointFor(width: number): Breakpoint {
  if (width >= DESKTOP_MIN) return "desktop";
  if (width >= TABLET_MIN) return "tablet";
  return "phone";
}

/** How wide the window is. A phone app on a phone is always "phone"; the web build follows the window. */
export function useBreakpoint(): Breakpoint {
  const { width } = useWindowDimensions();
  return Platform.OS === "web" ? breakpointFor(width) : "phone";
}
