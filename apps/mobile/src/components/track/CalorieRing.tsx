import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { useThemeStore } from "../../theme/theme";
import { BRAND, PRISM } from "../../theme/brand";
import { MetalText } from "../prism/MetalText";
import { LiquidMetal } from "../prism/LiquidMetal";

const SIZE = 220;
const STROKE = 14;

/**
 * Today's calories against the daily goal, as a ring: coral-pink in Light and Dark, prism colours
 * in Prism. Tapping it opens the goal.
 */
export function CalorieRing({ eaten, goal, onPress }: { eaten: number; goal: number; onPress: () => void }) {
  const { colors } = useThemeStore();
  const radius = (SIZE - STROKE) / 2;
  const length = 2 * Math.PI * radius;
  const share = goal > 0 ? Math.min(eaten / goal, 1) : 0;
  const stops = colors.prism
    ? PRISM
    : colors.pearl
      ? ["#B9A8FF", "#9FDCE6", "#F2D9A6", "#F4B6D2"]
      : [BRAND.coral, BRAND.pink, BRAND.magenta];
  const figure = eaten.toLocaleString();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.wrap}
      accessibilityRole="button"
      accessibilityLabel={`${figure} of ${goal.toLocaleString()} calories eaten today. Change your daily goal.`}
    >
      <Svg width={SIZE} height={SIZE}>
        <Defs>
          <LinearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            {stops.map((color, i) => (
              <Stop key={color} offset={i / (stops.length - 1)} stopColor={color} />
            ))}
          </LinearGradient>
        </Defs>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={radius} stroke={colors.borderColor} strokeWidth={STROKE} fill="none" />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={radius}
          stroke="url(#ring)"
          strokeWidth={STROKE}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${length * share} ${length}`}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </Svg>
      {/* In Prism the arc is liquid chrome, over the gradient one (which shows if the metal can't draw). */}
      {(colors.prism || colors.pearl) && share > 0 ? (
        <LiquidMetal style={StyleSheet.absoluteFill} tint={1} arc={{ stroke: STROKE, sweep: share * 360 }} />
      ) : null}
      <View style={styles.center} pointerEvents="none">
        {colors.prism || colors.pearl ? (
          <MetalText fontSize={52} style={styles.figure} center>
            {figure}
          </MetalText>
        ) : (
          <Text style={[styles.figure, { color: colors.textPrimary }]}>{figure}</Text>
        )}
        <Text style={[styles.goal, { color: colors.textSecondary }]}>of {goal.toLocaleString()} kcal</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: "center", width: SIZE, height: SIZE, marginVertical: 18 },
  center: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  figure: { fontSize: 52, fontWeight: "800", letterSpacing: -1.5 },
  goal: { fontSize: 14, marginTop: 2 },
});
