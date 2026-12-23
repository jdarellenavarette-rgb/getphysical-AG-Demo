import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { PROFILE_SPORTS } from "sodia-core";
import { useThemeStore } from "../../theme/theme";

/** Up to 8 sports to show on a profile, picked as chips. */
export function SportsPicker({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  const { colors } = useThemeStore();
  const toggle = (sport: string) =>
    onChange(value.includes(sport) ? value.filter((s) => s !== sport) : value.length < 8 ? [...value, sport] : value);
  return (
    <View style={styles.wrap} accessibilityLabel="Sports">
      {PROFILE_SPORTS.map((sport) => {
        const on = value.includes(sport);
        return (
          <TouchableOpacity
            key={sport}
            onPress={() => toggle(sport)}
            style={[
              styles.chip,
              {
                borderColor: on ? colors.textPrimary : colors.borderColor,
                backgroundColor: on ? colors.textPrimary : colors.bgCard,
              },
            ]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
          >
            <Text style={[styles.text, { color: on ? colors.bgScreen : colors.textPrimary }]}>{sport}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  text: { fontSize: 13, fontWeight: "600" },
});
