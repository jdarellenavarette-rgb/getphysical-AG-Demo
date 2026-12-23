import type { ViewStyle } from "react-native";

/** The GetPhysical brand colours, as on the website and the business card. */
export const BRAND = {
  coral: "#FC8364",
  pink: "#FB437F",
  magenta: "#FC01CD",
  /** The deeper magenta used for buttons and links: white text on it, and it on white, both read well. */
  solid: "#D0007A",
} as const;

/** Coral to pink to magenta: for brand moments (story rings, the create button), not behind small text. */
export const brandGradient: ViewStyle = {
  backgroundColor: BRAND.pink,
  backgroundImage: `linear-gradient(100deg, ${BRAND.coral} 0%, ${BRAND.pink} 45%, ${BRAND.magenta} 100%)`,
};

/**
 * Deep satin magenta for filled buttons, active tabs and chips, with white text: a berry tone lit
 * from above, with a thin light edge along the top, so it reads as a material rather than flat ink.
 * White text on it stays above 4.5:1 from top to bottom.
 */
export const satin: ViewStyle = {
  backgroundColor: "#A8106A",
  backgroundImage: "linear-gradient(180deg, #C2187A 0%, #8E0A57 100%)",
  boxShadow: "inset 0px 1px 0px rgba(255, 255, 255, 0.22), 0px 1px 2px rgba(0, 0, 0, 0.35)",
};
