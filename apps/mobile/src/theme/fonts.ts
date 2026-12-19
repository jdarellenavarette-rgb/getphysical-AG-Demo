import { Platform, type TextStyle } from "react-native";

/**
 * Headlines and big numbers in Archivo, the brand's headline face on the website and in the Business
 * Suite. Everything else stays in the phone's own font, as in Meta's apps. The phone build has no
 * Archivo file, so there headlines keep the system font.
 */
export const displayFont: TextStyle =
  Platform.OS === "web"
    ? { fontFamily: '"Archivo", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }
    : {};
