// Native views that ship inside Expo Go but are not simulated by jest-expo.
import type * as ReactNative from "react-native";

// FlashList measures its container natively; this gives it a phone-sized one so rows render in tests.
require("@shopify/flash-list/jestSetup");

jest.mock("react-native-webview", () => {
  const { View } = jest.requireActual<typeof ReactNative>("react-native");
  return { __esModule: true, WebView: View, default: View };
});
jest.mock("react-native-maps", () => {
  const { View } = jest.requireActual<typeof ReactNative>("react-native");
  return { __esModule: true, default: View, Marker: View, Polyline: View, PROVIDER_GOOGLE: "google" };
});
// Push notifications need a phone build; in tests no notification has been tapped and none can be sent.
jest.mock("expo-notifications", () => ({
  AndroidImportance: { HIGH: 4 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: false })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: false })),
  getExpoPushTokenAsync: jest.fn(async () => {
    throw new Error("Push notifications need a phone build");
  }),
  useLastNotificationResponse: () => null,
  clearLastNotificationResponse: jest.fn(),
}));
