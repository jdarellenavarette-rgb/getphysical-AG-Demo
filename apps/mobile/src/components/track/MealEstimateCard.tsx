import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Check } from "../../theme/icons";
import type { ManualMealInput } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK } from "../../theme/brand";
import type { OracleAnalysisResult } from "../../services/oracleNutritionService";
import { ManualMealForm } from "./ManualMealForm";
import { styles } from "./FoodTrackerView.styles";

/**
 * The estimate for what the member described. Anything not recognised is listed, not guessed;
 * the member can log the recognised part, or add the meal themselves.
 */
export function MealEstimateCard({
  draft,
  onLog,
  onLogManual,
  onDiscard,
}: {
  draft: OracleAnalysisResult;
  onLog: () => void;
  onLogManual: (meal: ManualMealInput) => void;
  onDiscard: () => void;
}) {
  const { colors } = useThemeStore();
  const unmatched = draft.unmatched ?? [];
  const [manual, setManual] = useState(draft.items.length === 0);

  return (
    <View
      style={[styles.draftResultCard, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
    >
      {draft.items.length > 0 && (
        <>
          <View style={styles.draftHeaderRow}>
            <Text style={[styles.draftTitle, { color: colors.textPrimary }]}>{draft.headline}</Text>
            <Text style={[styles.draftCals, { color: colors.energy }]}>{draft.totalCalories} kcal</Text>
          </View>
          <Text style={[styles.draftCommentary, { color: colors.textMuted }]}>{draft.guruCommentary}</Text>
          <View style={styles.draftMacrosRow}>
            <Text style={[styles.macroPill, { color: "#3B82F6" }]}>P: {draft.totalProtein}g</Text>
            <Text style={[styles.macroPill, { color: "#10B981" }]}>C: {draft.totalCarbs}g</Text>
            <Text style={[styles.macroPill, { color: "#F59E0B" }]}>F: {draft.totalFat}g</Text>
          </View>
          <View style={styles.draftItemsList}>
            {draft.items.map((it, idx) => (
              <Text key={idx} style={[styles.draftItemLine, { color: colors.textMuted }]}>
                • {it.portion} {it.name} ({it.cal} kcal)
              </Text>
            ))}
          </View>
        </>
      )}
      {unmatched.length > 0 && (
        <Text style={[styles.draftCommentary, { color: "#F59E0B", fontStyle: "normal" }]} accessibilityRole="alert">
          {draft.items.length === 0 ? "We couldn't recognise this meal" : "Not recognised, so not counted"}:{" "}
          {unmatched.join(", ")}. Add it manually with the numbers from its label.
        </Text>
      )}
      {manual ? (
        <ManualMealForm
          defaultName={unmatched.join(", ")}
          onSave={onLogManual}
          onCancel={() => (draft.items.length === 0 ? onDiscard() : setManual(false))}
        />
      ) : (
        <>
          <TouchableOpacity onPress={onLog} style={styles.commitMealBtn} accessibilityRole="button">
            <Check size={16} color={SATIN_INK} style={{ marginRight: 6 }} />
            <Text style={styles.commitMealBtnText}>Log this meal</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setManual(true)} style={styles.discardDraftBtn} accessibilityRole="button">
            <Text style={[styles.discardDraftText, { color: colors.textPrimary }]}>Add it manually instead</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onDiscard} style={styles.discardDraftBtn} accessibilityRole="button">
            <Text style={[styles.discardDraftText, { color: colors.textMuted }]}>Discard</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}
