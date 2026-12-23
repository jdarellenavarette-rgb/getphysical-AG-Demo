import React, { useEffect } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { PRISM } from "../../theme/brand";
import { useMotionAllowed } from "./useMotionAllowed";
import { PEARL_ACTIVE } from "../../theme/savedTheme";

/** Prism: polished chrome with prism glints. Pearl: pearl white with pastel iridescence. */
const CHROME = ["#F4F6FA", "#8E949E", PRISM[0], "#E6E9EE", "#3A3F4C", PRISM[2], "#D9DEE5", PRISM[4]];
const PEARL = ["#FFFFFF", "#B9A8FF", "#E9E7F0", "#9FDCE6", "#FFFFFF", "#F2D9A6", "#C9C6D3", "#F4B6D2"];
const stops = PEARL_ACTIVE ? PEARL : CHROME;
const sweep: ViewStyle = {
  backgroundColor: stops[0],
  backgroundImage: `conic-gradient(${stops.join(", ")}, ${stops[0]})`,
};

/**
 * A story ring whose metal slowly travels around it: chrome in Prism, pearl in Pearl. The colour layer turns
 * on the UI thread; whatever sits inside (the photo) stays still.
 */
export function FlowingRing({
  size,
  style,
  children,
}: {
  size: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const motion = useMotionAllowed();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (!motion) {
      cancelAnimation(turn);
      return;
    }
    turn.value = withRepeat(withTiming(turn.value + 360, { duration: 6000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(turn);
  }, [motion, turn]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  // The colour layer is larger than the ring, so its corners never show while it turns.
  const layer = size * 1.5;
  return (
    <View style={[style, { width: size, height: size, borderRadius: size / 2, overflow: "hidden" }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.layer,
          sweep,
          { width: layer, height: layer, left: -(layer - size) / 2, top: -(layer - size) / 2 },
          spin,
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ layer: { position: "absolute", borderRadius: 999 } });
