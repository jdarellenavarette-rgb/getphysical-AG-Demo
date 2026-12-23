import type { ViewStyle } from "react-native";
import { METAL_THEME } from "./savedTheme";

/** The GetPhysical brand colours, as on the website and the business card. */
export const BRAND = {
  coral: "#FC8364",
  pink: "#FB437F",
  magenta: "#FC01CD",
  /** The deeper magenta used for buttons and links: white text on it, and it on white, both read well. */
  solid: "#D0007A",
} as const;

/** Coral to pink to magenta: for brand moments (story rings, the create button), not behind small text. */
const coralGradient: ViewStyle = {
  backgroundColor: BRAND.pink,
  backgroundImage: `linear-gradient(100deg, ${BRAND.coral} 0%, ${BRAND.pink} 45%, ${BRAND.magenta} 100%)`,
};

/**
 * The brand's coral → pink → magenta with a satin finish, for filled buttons, active tabs and chips
 * with white bold text. Bright enough to pop: coral at the leading edge, pink through the middle and
 * magenta at the end, with a soft light from above and a slight raised edge (light on top, shade underneath). White bold
 * text stays above 3.5:1 at the coral edge and 4:1 from the middle on.
 */
const coralSatin: ViewStyle = {
  backgroundColor: "#E0307A",
  backgroundImage:
    "linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0) 50%, rgba(0, 0, 0, 0.06) 100%), " +
    "linear-gradient(110deg, #E85A45 0%, #E8306C 40%, #D612A6 100%)",
  boxShadow:
    "inset 0px 1px 0px rgba(255, 255, 255, 0.35), inset 0px -2px 0px rgba(90, 0, 50, 0.22), " +
    "0px 1px 1px rgba(0, 0, 0, 0.18), 0px 3px 8px rgba(214, 18, 120, 0.28)",
};

/** The prism colours, bright: for liquid metal, rings and small marks, never behind text. */
export const PRISM = ["#9D7CFF", "#4FD1C5", "#E9EEF5", "#F2C46D", "#F07EB0"] as const;

/** Prism's rings and the create button: violet, teal, silver, gold and rose. */
const prismGradient: ViewStyle = {
  backgroundColor: "#7F6BE0",
  backgroundImage: `linear-gradient(110deg, ${PRISM.join(", ")})`,
};

/**
 * Prism's filled buttons: a deep prism metal (violet, teal, rose and gold, darkened) under a polished
 * top light, so white bold text reads on every part of it.
 */
const prismSatin: ViewStyle = {
  backgroundColor: "#3B3560",
  backgroundImage:
    "linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.02) 48%, rgba(0, 0, 0, 0.18) 100%), " +
    "linear-gradient(110deg, #5B45C9 0%, #1F7E78 38%, #8A6A28 66%, #A23E6C 100%)",
  boxShadow:
    "inset 0px 1px 0px rgba(255, 255, 255, 0.45), inset 0px -2px 0px rgba(0, 0, 0, 0.35), " +
    "0px 1px 1px rgba(0, 0, 0, 0.4), 0px 4px 14px rgba(110, 90, 220, 0.28)",
};

/**
 * Pearl's filled buttons: iridescent pewter (lilac, sea-glass, champagne and rose, deep enough for
 * white bold text) under a soft pearly top light.
 */
const pearlSatin: ViewStyle = {
  backgroundColor: "#6C6790",
  backgroundImage:
    "linear-gradient(180deg, rgba(255, 255, 255, 0.32) 0%, rgba(255, 255, 255, 0.04) 50%, rgba(0, 0, 0, 0.1) 100%), " +
    "linear-gradient(110deg, #6E66A6 0%, #4E8794 36%, #8C7656 66%, #94607E 100%)",
  boxShadow:
    "inset 0px 1px 0px rgba(255, 255, 255, 0.6), inset 0px -2px 0px rgba(40, 30, 70, 0.2), " +
    "0px 1px 1px rgba(40, 30, 70, 0.12), 0px 4px 12px rgba(120, 100, 180, 0.22)",
};

/** Pearl's rings: soft pastel iridescence. */
const pearlGradient: ViewStyle = {
  backgroundColor: "#C9C2EC",
  backgroundImage: "linear-gradient(110deg, #B9A8FF, #9FDCE6, #F3F0FA, #F2D9A6, #F4B6D2)",
};

/** Brand moments (story rings, the create button), not behind small text: coral-pink, or prism/pearl. */
export const brandGradient: ViewStyle =
  METAL_THEME === "prism" ? prismGradient : METAL_THEME === "pearl" ? pearlGradient : coralGradient;
/** Filled buttons, active tabs and chips with white bold text: coral-pink satin, or prism/pearl metal. */
export const satin: ViewStyle =
  METAL_THEME === "prism" ? prismSatin : METAL_THEME === "pearl" ? pearlSatin : coralSatin;
