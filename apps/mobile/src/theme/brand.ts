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
 * The brand's coral → pink → magenta with a satin finish, for filled buttons, active tabs and chips
 * with white bold text. Bright enough to pop: coral at the leading edge, pink through the middle and
 * magenta at the end, with a soft light from above and a slight raised edge (light on top, shade underneath). White bold
 * text stays above 3.5:1 at the coral edge and 4:1 from the middle on.
 */
export const satin: ViewStyle = {
  backgroundColor: "#E0307A",
  backgroundImage:
    "linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0) 50%, rgba(0, 0, 0, 0.06) 100%), " +
    "linear-gradient(110deg, #E85A45 0%, #E8306C 40%, #D612A6 100%)",
  boxShadow:
    "inset 0px 1px 0px rgba(255, 255, 255, 0.35), inset 0px -2px 0px rgba(90, 0, 50, 0.22), " +
    "0px 1px 1px rgba(0, 0, 0, 0.18), 0px 3px 8px rgba(214, 18, 120, 0.28)",
};
