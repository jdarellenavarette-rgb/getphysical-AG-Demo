import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { satin } from "../../theme/brand";
import { useThemeStore } from "../../theme/theme";
import { LiquidMetal } from "../prism/LiquidMetal";

/** One pill split in two: Lift on the left, Move on the right; each opens its tracker. Chrome in Prism. */
export function LiftMoveButton({ onLift, onMove }: { onLift: () => void; onMove: () => void }) {
  const { colors } = useThemeStore();
  const ink = colors.pearl ? styles.dark : null;
  const halves = (
    <>
      <TouchableOpacity onPress={onLift} style={styles.half} accessibilityRole="button" accessibilityLabel="Lift">
        <Text style={[styles.label, ink]}>Lift</Text>
      </TouchableOpacity>
      <View style={[styles.divider, colors.pearl && styles.darkDivider]} />
      <TouchableOpacity onPress={onMove} style={styles.half} accessibilityRole="button" accessibilityLabel="Move">
        <Text style={[styles.label, ink]}>Move</Text>
      </TouchableOpacity>
    </>
  );
  return colors.prism || colors.pearl ? (
    <LiquidMetal style={styles.pill} tint={0.9}>
      {halves}
    </LiquidMetal>
  ) : (
    <View style={[styles.pill, satin]}>{halves}</View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: "row", height: 58, borderRadius: 29, marginHorizontal: 16, marginTop: 6 },
  half: { flex: 1, alignItems: "center", justifyContent: "center", zIndex: 1 },
  label: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: 0.3,
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowRadius: 4,
  },
  dark: { color: "#1C1D24", textShadowColor: "rgba(255,255,255,0.6)" },
  darkDivider: { backgroundColor: "rgba(28,29,36,0.25)" },
  divider: { width: 1, marginVertical: 12, backgroundColor: "rgba(255,255,255,0.45)", zIndex: 1 },
});
