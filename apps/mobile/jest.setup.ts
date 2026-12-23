import { Image as RNImage } from "react-native";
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

// Solar's icon package ships only ES modules, which Jest's CommonJS runtime can't load. In tests each
// icon is a blank stand-in of the same size; the app and the web build draw the real icons.
jest.mock("@solar-icons/react-native/linear", () => require("./__tests__/helpers/solarStandIn").icons, {
  virtual: true,
});
jest.mock("@solar-icons/react-native/bold", () => require("./__tests__/helpers/solarStandIn").icons, {
  virtual: true,
});

// Skia draws on the phone's graphics chip, which tests don't have: the liquid-metal canvas draws nothing here.
jest.mock("./src/components/prism/LiquidMetalCanvas", () => ({ __esModule: true, default: () => null }));
// Reanimated runs on the phone's UI thread; in tests a small stand-in jumps animations to their end.
jest.mock("react-native-reanimated", () => require("./__tests__/helpers/reanimatedStandIn").reanimated);

// jest-expo's stand-in for the native image size lookup still uses the old callback shape, which the
// current React Native no longer passes; answer like the real Image.getSize (promise and callbacks).
RNImage.getSize = ((_uri: string, success?: (width: number, height: number) => void) => {
  success?.(320, 240);
  return Promise.resolve({ width: 320, height: 240 });
}) as typeof RNImage.getSize;
