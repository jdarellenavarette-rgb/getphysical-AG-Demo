import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useThemeStore } from "../../theme/theme";
import { haptics } from "../../lib/haptics";

interface ChoiceChipsProps<T extends string | number> {
  label: string;
  options: readonly { value: T; label: string }[];
  selected: T | null;
  onSelect: (value: T) => void;
}

/** A labelled row of choices, one selected at a time. Wraps onto more lines when needed. */
export function ChoiceChips<T extends string | number>({ label, options, selected, onSelect }: ChoiceChipsProps<T>) {
  const { colors } = useThemeStore();
  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((option) => {
          const isSelected = option.value === selected;
          return (
            <TouchableOpacity
              key={String(option.value)}
              onPress={() => {
                haptics.tap();
                onSelect(option.value);
              }}
              style={[
                styles.chip,
                { borderColor: isSelected ? colors.accent : colors.borderColor },
                isSelected && { backgroundColor: colors.accentMuted },
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
            >
              <Text style={[styles.chipText, { color: isSelected ? colors.accent : colors.textPrimary }]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 12 },
  label: { fontSize: 12, fontWeight: "600", marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 40, justifyContent: "center", paddingHorizontal: 12, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: "600" },
});
