import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useThemeStore } from "../../theme/theme";
import { todaysWater, useTrackingStore } from "../../store/trackingStore";
import { styles } from "./FoodTrackerView.styles";

const AMOUNTS = [
  { liters: 0.25, label: "+250ml Cup" },
  { liters: 0.5, label: "+500ml Bottle" },
  { liters: 1.0, label: "+1.0L Shaker" },
] as const;

/** Today's water, against the daily target. */
export function HydrationCard() {
  const { colors } = useThemeStore();
  const { dailyTargets, addHydration } = useTrackingStore();
  const hydrationLiters = useTrackingStore(todaysWater);
  return (
    <View style={[styles.hydrationCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <View style={styles.hydrationHeader}>
        <Text style={[styles.hydrationTitle, { color: colors.textPrimary }]}>Water</Text>
        <Text style={[styles.hydrationVal, { color: colors.accent }]}>
          {hydrationLiters}L / {dailyTargets.hydration}L
        </Text>
      </View>
      <View style={[styles.waterTrack, { backgroundColor: colors.borderColor }]}>
        <View
          style={[
            styles.waterFill,
            {
              backgroundColor: colors.accent,
              width: `${Math.min(100, (hydrationLiters / dailyTargets.hydration) * 100)}%`,
            },
          ]}
        />
      </View>
      <View style={styles.hydrationActions}>
        {AMOUNTS.map((amount) => (
          <TouchableOpacity
            key={amount.label}
            onPress={() => addHydration(amount.liters)}
            style={[styles.hydroPill, { backgroundColor: colors.bgCardSecondary }]}
          >
            <Text style={[styles.hydroPillText, { color: colors.accent }]}>{amount.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
