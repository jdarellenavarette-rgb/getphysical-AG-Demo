import React from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  manualMealFormSchema,
  toManualMeal,
  type ManualMealForm as FormValues,
  type ManualMealInput,
} from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK, satin } from "../../theme/brand";

const FIELDS: { name: FieldPath<FormValues>; label: string; numeric: boolean }[] = [
  { name: "name", label: "Meal", numeric: false },
  { name: "calories", label: "kcal", numeric: true },
  { name: "protein", label: "Protein g", numeric: true },
  { name: "carbs", label: "Carbs g", numeric: true },
  { name: "fat", label: "Fat g", numeric: true },
];

/** "Add it manually": a meal the estimate did not recognise, with the numbers from its label. */
export function ManualMealForm({
  defaultName,
  onSave,
  onCancel,
}: {
  defaultName: string;
  onSave: (meal: ManualMealInput) => void;
  onCancel: () => void;
}) {
  const { colors } = useThemeStore();
  const form = useForm<FormValues>({
    resolver: zodResolver(manualMealFormSchema),
    mode: "onChange",
    defaultValues: { name: defaultName.slice(0, 120), calories: "", protein: "", carbs: "", fat: "" },
  });
  const { errors } = form.formState;
  const input = { color: colors.textPrimary, borderColor: colors.borderColor, backgroundColor: colors.bgCard };

  return (
    <View style={styles.box}>
      <View style={styles.grid}>
        {FIELDS.map((field) => (
          <View key={field.name} style={field.numeric ? styles.small : styles.wide}>
            <Text style={[styles.label, { color: colors.textMuted }]}>{field.label}</Text>
            <Controller
              control={form.control}
              name={field.name}
              render={({ field: f }) => (
                <TextInput
                  value={f.value}
                  onChangeText={f.onChange}
                  onBlur={f.onBlur}
                  keyboardType={field.numeric ? "decimal-pad" : "default"}
                  maxLength={field.numeric ? 6 : 120}
                  style={[styles.input, input, errors[field.name] && styles.invalid]}
                  accessibilityLabel={field.label}
                />
              )}
            />
          </View>
        ))}
      </View>
      {Object.values(errors)[0]?.message ? (
        <Text style={styles.error} accessibilityRole="alert">
          {Object.values(errors)[0]?.message}
        </Text>
      ) : null}
      <TouchableOpacity
        onPress={() => void form.handleSubmit((values) => onSave(toManualMeal(values)))()}
        style={styles.save}
        accessibilityRole="button"
      >
        <Text style={styles.saveText}>Log this meal</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onCancel} style={styles.cancel} accessibilityRole="button">
        <Text style={[styles.cancelText, { color: colors.textMuted }]}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 10, gap: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  wide: { width: "100%" },
  small: { flexBasis: "22%", flexGrow: 1 },
  label: { fontSize: 11, fontWeight: "600", marginBottom: 4 },
  input: { height: 40, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, fontSize: 13 },
  invalid: { borderColor: "#F87171" },
  error: { color: "#F87171", fontSize: 12 },
  save: { ...satin, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  saveText: { color: SATIN_INK, fontSize: 14, fontWeight: "700" },
  cancel: { minHeight: 40, alignItems: "center", justifyContent: "center" },
  cancelText: { fontSize: 13, fontWeight: "600" },
});
