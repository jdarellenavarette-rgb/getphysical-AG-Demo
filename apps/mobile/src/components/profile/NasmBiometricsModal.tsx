import React, { useState } from "react";
import { Animated, View, Text, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { Modal } from "../common/Modal";
import { X, Calculator, Check } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK } from "../../theme/brand";
import { bodyMetricsSchema } from "sodia-core";
import { useTrackingStore } from "../../store/trackingStore";
import { SheetBackdrop, SheetGrabber } from "../common/SheetParts";
import { useSwipeDownToClose } from "../../hooks/useDismissGestures";
import { showAlert } from "../../lib/alerts";
import { styles } from "./NasmBiometricsModal.styles";
import { NumberField, OptionPills, TargetSummary } from "./BiometricsParts";

interface NasmBiometricsModalProps {
  visible: boolean;
  onClose: () => void;
}

const ACTIVITY_MULTIPLIERS = {
  sedentary: { label: "Sedentary (Desk Job)", factor: 1.2 },
  light: { label: "Light (1-2 days/wk)", factor: 1.375 },
  moderate: { label: "Moderate (3-5 days/wk)", factor: 1.55 },
  heavy: { label: "Very active (6-7 days/wk)", factor: 1.725 },
  athlete: { label: "Elite Athlete (2x/day)", factor: 1.9 },
};

const GOAL_ADJUSTMENTS = {
  hypertrophy: { label: "Hypertrophy (Build Muscle)", calDelta: 350, proteinPerKg: 2.2 },
  fat_loss: { label: "Fat Loss & Definition", calDelta: -450, proteinPerKg: 2.2 },
  strength: { label: "Maximal Strength & Power", calDelta: 200, proteinPerKg: 2.0 },
  endurance: { label: "Endurance & Conditioning", calDelta: 150, proteinPerKg: 1.8 },
  maintenance: { label: "Maintenance & Recovery", calDelta: 0, proteinPerKg: 1.8 },
};

export function NasmBiometricsModal({ visible, onClose }: NasmBiometricsModalProps) {
  const { colors } = useThemeStore();
  const swipe = useSwipeDownToClose(() => onClose());
  const { userBiometrics, updateBiometrics } = useTrackingStore();

  const [age, setAge] = useState(String(userBiometrics.age));
  const [gender, setGender] = useState<"male" | "female">(userBiometrics.gender);
  const [heightCm, setHeightCm] = useState(String(userBiometrics.heightCm));
  const [weightKg, setWeightKg] = useState(String(userBiometrics.weightKg));
  const [activity, setActivity] = useState<keyof typeof ACTIVITY_MULTIPLIERS>(userBiometrics.activityLevel);
  const [goal, setGoal] = useState<keyof typeof GOAL_ADJUSTMENTS>(userBiometrics.goal);

  if (!visible) return null;

  const numAge = parseInt(age, 10) || 25;
  const numHeight = parseFloat(heightCm) || 175;
  const numWeight = parseFloat(weightKg) || 80;

  // Mifflin-St Jeor equation
  const bmr = Math.round(10 * numWeight + 6.25 * numHeight - 5 * numAge + (gender === "male" ? 5 : -161));
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activity].factor);
  const targetCalories = Math.max(1200, tdee + GOAL_ADJUSTMENTS[goal].calDelta);
  const targetProtein = Math.round(numWeight * GOAL_ADJUSTMENTS[goal].proteinPerKg);
  const targetFat = Math.round((targetCalories * 0.25) / 9);
  const targetCarbs = Math.round((targetCalories - targetProtein * 4 - targetFat * 9) / 4);
  const bmi = +(numWeight / Math.pow(numHeight / 100, 2)).toFixed(1);

  const handleSave = () => {
    const checked = bodyMetricsSchema.safeParse({
      age: numAge,
      gender,
      heightCm: numHeight,
      weightKg: numWeight,
      activityLevel: activity,
      goal,
      bmr: Math.max(0, bmr),
      tdee: Math.max(0, tdee),
      bmi,
    });
    if (!checked.success) {
      showAlert("Check your details", "Age 13 to 120, height 50 to 272 cm, weight 20 to 400 kg.");
      return;
    }
    updateBiometrics(
      { age: numAge, gender, heightCm: numHeight, weightKg: numWeight, activityLevel: activity, goal, bmr, tdee, bmi },
      {
        calories: targetCalories,
        protein: targetProtein,
        carbs: targetCarbs,
        fat: targetFat,
        hydration: +(numWeight * 0.038).toFixed(1),
      },
    );
    showAlert(
      "Targets saved",
      `Daily Targets: ${targetCalories} kcal (P: ${targetProtein}g • C: ${targetCarbs}g • F: ${targetFat}g)`,
    );
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <SheetBackdrop onPress={onClose} />
        <Animated.View
          style={[
            styles.sheetCard,
            { backgroundColor: colors.bgCard, borderColor: colors.borderColor },
            swipe.sheetStyle,
          ]}
        >
          <SheetGrabber panHandlers={swipe.panHandlers} />
          <View style={styles.header}>
            <View style={styles.badgeRow}>
              <Calculator size={16} color={colors.accent} />
              <Text style={[styles.badgeText, { color: colors.accent }]}>Body metrics & targets</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <TargetSummary
              calories={targetCalories}
              protein={targetProtein}
              carbs={targetCarbs}
              fat={targetFat}
              bmr={bmr}
              tdee={tdee}
              bmi={bmi}
            />

            {/* BIOMETRIC INPUTS */}
            <Text style={[styles.labelTitle, { color: colors.textPrimary }]}>Physical Biometrics</Text>
            <View style={styles.inputsGrid}>
              <NumberField label="Age (yrs)" value={age} onChangeText={setAge} />
              <NumberField label="Height (cm)" value={heightCm} onChangeText={setHeightCm} />
              <NumberField label="Weight (kg)" value={weightKg} onChangeText={setWeightKg} />
            </View>

            {/* GENDER ROW */}
            <View style={styles.genderRow}>
              {(["male", "female"] as const).map((g) => (
                <TouchableOpacity
                  key={g}
                  onPress={() => setGender(g)}
                  style={[
                    styles.genderBtn,
                    { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor },
                    gender === g && styles.genderBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.genderBtnText,
                      { color: colors.textMuted },
                      gender === g && styles.genderBtnTextActive,
                    ]}
                  >
                    {g.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* ATHLETIC GOAL */}
            <Text style={[styles.labelTitle, { color: colors.textPrimary, marginTop: 14 }]}>Your goal</Text>
            <OptionPills options={GOAL_ADJUSTMENTS} selected={goal} onSelect={setGoal} />

            {/* ACTIVITY LEVEL */}
            <Text style={[styles.labelTitle, { color: colors.textPrimary, marginTop: 14 }]}>
              Activity & Training Frequency
            </Text>
            <OptionPills options={ACTIVITY_MULTIPLIERS} selected={activity} onSelect={setActivity} />

            <TouchableOpacity onPress={handleSave} style={styles.saveCtaBtn}>
              <Check size={18} color={SATIN_INK} style={{ marginRight: 6 }} />
              <Text style={styles.saveCtaText}>Save & Apply Macro Targets</Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
