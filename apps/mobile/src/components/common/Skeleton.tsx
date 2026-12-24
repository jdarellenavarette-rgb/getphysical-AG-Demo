import React, { useEffect } from "react";
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useThemeStore } from "../../theme/theme";

/** One gray shape that breathes while content loads, the size of what will replace it. */
export function SkeletonBlock({
  width = "100%",
  height,
  radius = 6,
  style,
}: {
  width?: DimensionValue;
  /** Leave out when `style` sets the shape (an aspect ratio). */
  height?: DimensionValue;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useThemeStore();
  const pulse = useSharedValue(0.55);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 750 }), -1, true);
  }, [pulse]);
  const breathe = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View
      style={[{ width, height, borderRadius: radius, backgroundColor: colors.borderColor }, breathe, style]}
    />
  );
}

/** A post card's shape: author row, a 4:5 photo, then the action and caption lines. */
export function PostSkeleton() {
  return (
    <View style={styles.post} accessibilityLabel="Loading posts">
      <View style={styles.row}>
        <SkeletonBlock width={36} height={36} radius={18} />
        <View style={styles.lines}>
          <SkeletonBlock width="45%" height={11} />
          <SkeletonBlock width="25%" height={9} />
        </View>
      </View>
      <SkeletonBlock radius={0} style={styles.photo} />
      <View style={styles.caption}>
        <SkeletonBlock width="30%" height={12} />
        <SkeletonBlock width="80%" height={10} />
      </View>
    </View>
  );
}

/** List rows (messages, activity, people): a round photo and two lines each. */
export function RowsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <View accessibilityLabel="Loading">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.row, styles.listRow]}>
          <SkeletonBlock width={48} height={48} radius={24} />
          <View style={styles.lines}>
            <SkeletonBlock width={`${50 - (i % 3) * 8}%`} height={12} />
            <SkeletonBlock width={`${75 - (i % 2) * 15}%`} height={10} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  post: { paddingVertical: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14 },
  listRow: { paddingVertical: 10 },
  lines: { flex: 1, gap: 7 },
  photo: { width: "100%", aspectRatio: 4 / 5, marginTop: 10 },
  caption: { gap: 8, paddingHorizontal: 14, marginTop: 12 },
});
