import { create } from "zustand";
import { Appearance } from "react-native";
import * as SecureStore from "../lib/secureStorage";
import { PRISM_ACTIVE, THEME_KEY, restartForTheme, savedPreference, type ThemePreference } from "./savedTheme";

export type { ThemePreference } from "./savedTheme";

export type ThemeMode = "dark" | "light";

export interface ColorPalette {
  mode: ThemeMode;
  bgScreen: string;
  bgHeader: string;
  bgCard: string;
  bgCardSecondary: string;
  bgDock: string;
  bgInput: string;
  borderColor: string;
  borderLight: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  /** Brand magenta for text, icons and links: readable on this theme's background. */
  accent: string;
  /** Brand magenta for filled buttons, with white text on top. */
  accentSolid: string;
  accentMuted: string;
  accentGreen: string;
  /** Brand coral for energy: calories, the daily goal and streaks. Readable on this theme's background. */
  energy: string;
  statusBarStyle: "light-content" | "dark-content";
  /** Prism: silver text and liquid-metal accents instead of the coral-pink brand. */
  prism?: boolean;
}

export const darkTheme: ColorPalette = {
  mode: "dark",
  bgScreen: "#09090B",
  bgHeader: "#09090B",
  bgCard: "#141418",
  bgCardSecondary: "#18181B",
  bgDock: "#16161A",
  bgInput: "#18181B",
  borderColor: "#27272A",
  borderLight: "#202026",
  textPrimary: "#FAFAFA",
  textSecondary: "#A1A1AA",
  textMuted: "#71717A",
  accent: "#FF6FAE",
  accentSolid: "#D0007A",
  accentMuted: "rgba(255, 111, 174, 0.16)",
  accentGreen: "#10B981",
  energy: "#FC8364",
  statusBarStyle: "light-content",
};

export const lightTheme: ColorPalette = {
  mode: "light",
  bgScreen: "#F4F4F5",
  bgHeader: "#FFFFFF",
  bgCard: "#FFFFFF",
  bgCardSecondary: "#F8FAFC",
  bgDock: "#FFFFFF",
  bgInput: "#E4E4E7",
  borderColor: "#E2E8F0",
  borderLight: "#F1F5F9",
  textPrimary: "#09090B",
  textSecondary: "#475569",
  textMuted: "#64748B",
  accent: "#D0007A",
  accentSolid: "#D0007A",
  accentMuted: "rgba(208, 0, 122, 0.08)",
  accentGreen: "#059669",
  energy: "#C2412A",
  statusBarStyle: "dark-content",
};

/** Prism: near-black, soft-white text, silver for links and figures; colour comes only from the liquid metal. */
export const prismTheme: ColorPalette = {
  mode: "dark",
  bgScreen: "#0B0B0F",
  bgHeader: "#0B0B0F",
  bgCard: "#15161B",
  bgCardSecondary: "#1B1C22",
  bgDock: "#15161B",
  bgInput: "#1B1C22",
  borderColor: "#24262D",
  borderLight: "#1D1F25",
  textPrimary: "#ECEEF2",
  textSecondary: "#9BA1AC",
  textMuted: "#7C828D",
  accent: "#C9CED6",
  accentSolid: "#3A3E48",
  accentMuted: "rgba(201, 206, 214, 0.12)",
  accentGreen: "#4FD1C5",
  energy: "#C9CED6",
  statusBarStyle: "light-content",
  prism: true,
};

const systemMode = (): ThemeMode => (Appearance.getColorScheme() === "dark" ? "dark" : "light");
const resolve = (preference: ThemePreference): ThemeMode =>
  preference === "system" ? systemMode() : preference === "light" ? "light" : "dark";
// Prism is set when the app starts (its buttons and rings are drawn from it), so it holds for the session.
const paletteFor = (mode: ThemeMode): ColorPalette =>
  PRISM_ACTIVE ? prismTheme : mode === "light" ? lightTheme : darkTheme;
const startPreference = savedPreference();

interface ThemeState {
  /** What the person chose. */
  preference: ThemePreference;
  /** The theme actually on screen. */
  themeMode: ThemeMode;
  colors: ColorPalette;
  setPreference: (preference: ThemePreference) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  preference: startPreference,
  themeMode: resolve(startPreference),
  colors: paletteFor(resolve(startPreference)),
  setPreference: (preference) => {
    // Into or out of Prism: save, then start the app again so every screen takes it.
    if ((preference === "prism") !== PRISM_ACTIVE) {
      set({ preference });
      SecureStore.setItemAsync(THEME_KEY, preference)
        .catch(() => undefined)
        .finally(restartForTheme);
      return;
    }
    const themeMode = resolve(preference);
    set({ preference, themeMode, colors: paletteFor(themeMode) });
    SecureStore.setItemAsync(THEME_KEY, preference).catch(() => undefined);
  },
}));

/** Restores the saved choice and keeps "system" in step with the phone. Call once at startup. */
export function initTheme(): () => void {
  SecureStore.getItemAsync(THEME_KEY)
    .then((saved) => {
      if ((saved === "light" || saved === "dark" || saved === "system") && !PRISM_ACTIVE) {
        const themeMode = resolve(saved);
        useThemeStore.setState({ preference: saved, themeMode, colors: paletteFor(themeMode) });
      }
    })
    .catch(() => undefined);

  const subscription = Appearance.addChangeListener(() => {
    if (useThemeStore.getState().preference !== "system") return;
    const themeMode = systemMode();
    useThemeStore.setState({ themeMode, colors: paletteFor(themeMode) });
  });
  return () => subscription.remove();
}
