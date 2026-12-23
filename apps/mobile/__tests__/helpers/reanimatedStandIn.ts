/**
 * A small stand-in for Reanimated in tests (its own mock needs the phone's UI thread). Values are
 * plain objects and animations jump to their end, which is all the screens under test need.
 */
import { View } from "react-native";

const value = <T>(initial: T) => ({ value: initial });

export const reanimated = {
  __esModule: true,
  default: { View },
  View,
  useSharedValue: value,
  useDerivedValue: <T>(fn: () => T) => ({ value: fn() }),
  useAnimatedStyle: <T>(fn: () => T) => fn(),
  useFrameCallback: () => undefined,
  withTiming: <T>(to: T) => to,
  withSpring: <T>(to: T) => to,
  withRepeat: <T>(animation: T) => animation,
  cancelAnimation: () => undefined,
  runOnJS:
    <A extends unknown[]>(fn: (...args: A) => void) =>
    (...args: A) =>
      fn(...args),
  Easing: { linear: (t: number) => t, inOut: () => (t: number) => t, ease: (t: number) => t },
};
