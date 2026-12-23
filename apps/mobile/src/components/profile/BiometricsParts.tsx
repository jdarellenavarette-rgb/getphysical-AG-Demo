import React from "react";
import { View, Text, TouchableOpacity, TextInput } from "react-native";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK } from "../../theme/brand";
import { styles } from "./NasmBiometricsModal.styles";

/** One labelled number box: age, height or weight. */
export function NumberField({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
}) {
  const { colors } = useThemeStore();
  return (
    <View style={styles.inputCol}>
      <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>{label}</Text>
      <TextInput
        style={[
          styles.inputBox,
          { backgroundColor: colors.bgCardSecondary, color: colors.textPrimary, borderColor: colors.borderColor },
        ]}
        value={value}
        onChangeText={onChangeText}
        keyboardType="numeric"
        accessibilityLabel={label}
      />
    </View>
  );
}

/** Pick one of several labelled options. */
export function OptionPills<K extends string>({
  options,
  selected,
  onSelect,
}: {
  options: Record<K, { label: string }>;
  selected: K;
  onSelect: (key: K) => void;
}) {
  const { colors } = useThemeStore();
  return (
    <View style={styles.optionsWrap}>
      {(Object.keys(options) as K[]).map((k) => (
        <TouchableOpacity
          key={k}
          onPress={() => onSelect(k)}
          style={[
            styles.optionPill,
            { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor },
            selected === k && styles.optionPillActive,
          ]}
          accessibilityRole="button"
          accessibilityState={{ selected: selected === k }}
        >
          <Text style={[styles.optionText, { color: colors.textPrimary }, selected === k && { color: SATIN_INK }]}>
            {options[k].label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

/** The daily calories and macros worked out from the details below it. */
export function TargetSummary(props: {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  bmr: number;
  tdee: number;
  bmi: number;
}) {
  const { colors } = useThemeStore();
  const macros = [
    { value: props.protein, label: "Protein", color: "#3B82F6" },
    { value: props.carbs, label: "Carbs", color: "#10B981" },
    { value: props.fat, label: "Fats", color: "#F59E0B" },
  ];
  return (
    <View style={[styles.targetHud, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}>
      <Text style={[styles.hudTitle, { color: colors.textMuted }]}>Recommended athletic target</Text>
      <Text style={[styles.hudCalories, { color: colors.energy }]}>
        {props.calories} <Text style={[styles.hudKcal, { color: colors.energy }]}>kcal/day</Text>
      </Text>
      <View style={styles.macrosSplitRow}>
        {macros.map((m) => (
          <View key={m.label} style={styles.macroPill}>
            <Text style={[styles.macroPillVal, { color: m.color }]}>{m.value}g</Text>
            <Text style={styles.macroPillLabel}>{m.label}</Text>
          </View>
        ))}
      </View>
      <Text style={[styles.hudMeta, { color: colors.textMuted }]}>
        BMR: {props.bmr} kcal • TDEE: {props.tdee} kcal • BMI: {props.bmi}
      </Text>
    </View>
  );
}
