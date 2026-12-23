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
 * The brand's coral → pink → magenta, deepened to a satin finish, for filled buttons, active tabs and
 * chips with white text. The coral shows at the leading edge, pink through the middle and magenta at
 * the end, with a soft light from above and a thin light edge along the top. Every stop keeps white
 * text above 4.5:1.
 */
export const satin: ViewStyle = {
  backgroundColor: "#B8127A",
  backgroundImage:
    "linear-gradient(180deg, rgba(255, 255, 255, 0.10) 0%, rgba(255, 255, 255, 0) 45%, rgba(0, 0, 0, 0.14) 100%), " +
    "linear-gradient(110deg, #CC4A3C 0%, #C8245E 38%, #A80A80 100%)",
  boxShadow: "inset 0px 1px 0px rgba(255, 255, 255, 0.22), 0px 1px 2px rgba(0, 0, 0, 0.35)",
};
