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

const prismSweep: ViewStyle = {
  backgroundColor: PRISM[0],
  backgroundImage: `linear-gradient(90deg, ${PRISM.join(", ")}, ${PRISM[0]})`,
};

/**
 * A ring whose prism colours slowly travel around it (story rings in Prism). The colour layer turns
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
          prismSweep,
          { width: layer, height: layer, left: -(layer - size) / 2, top: -(layer - size) / 2 },
          spin,
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ layer: { position: "absolute", borderRadius: 999 } });
