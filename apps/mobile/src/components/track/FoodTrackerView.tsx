import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from "react-native";
import { Sparkles, Trash2 } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { haptics } from "../../lib/haptics";
import { useTrackingStore } from "../../store/trackingStore";
import { askOracleAiFoodGuru, type OracleAnalysisResult } from "../../services/oracleNutritionService";
import { manilaDate } from "../../lib/manilaTime";
import { HydrationCard } from "./HydrationCard";
import { MealEstimateCard } from "./MealEstimateCard";
import type { ManualMealInput } from "sodia-core";
import { styles } from "./FoodTrackerView.styles";
import { showAlert } from "../../lib/alerts";
import { SATIN_INK, satin } from "../../theme/brand";
import { refreshTrackingHistory } from "../../services/trackingHistory";
import { Refreshable } from "../common/Refreshable";

export function FoodTrackerView() {
  const { colors } = useThemeStore();
  const { foodMeals: allMeals, dailyTargets, saveFoodMeal, deleteFoodMeal, clearFoodMeals } = useTrackingStore();
  // The diary is today's, in Philippine time; older meals stay in Journey.
  const today = manilaDate();
  const foodMeals = allMeals.filter((meal) => manilaDate(meal.date) === today);
  const confirmClear = () =>
    showAlert("Clear today's meals?", "They are removed from your account.", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: () => clearFoodMeals(foodMeals.map((meal) => meal.id)) },
    ]);

  const [nlpInput, setNlpInput] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [oracleDraft, setOracleDraft] = useState<OracleAnalysisResult | null>(null);

  const totalCalories = foodMeals.reduce((acc, curr) => acc + curr.totalCal, 0);
  const totalProtein = foodMeals.reduce((acc, curr) => acc + curr.totalP, 0);
  const totalCarbs = foodMeals.reduce((acc, curr) => acc + curr.totalC, 0);
  const totalFat = foodMeals.reduce((acc, curr) => acc + curr.totalF, 0);

  const handleAskOracle = async () => {
    if (!nlpInput.trim()) return;
    setIsAnalyzing(true);
    try {
      const res = await askOracleAiFoodGuru(nlpInput.trim());
      setOracleDraft(res);
    } catch {
      showAlert("Couldn't estimate that meal", "Check your connection and try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLogManual = (meal: ManualMealInput) => {
    saveFoodMeal({
      name: meal.name,
      totalCal: Math.round(meal.calories),
      totalP: meal.protein,
      totalC: meal.carbs,
      totalF: meal.fat,
      items: [],
      oracleNotes: "Entered by hand",
    });
    setOracleDraft(null);
    setNlpInput("");
    haptics.success();
  };

  const handleCommitOracleMeal = () => {
    if (!oracleDraft) return;
    saveFoodMeal({
      name: oracleDraft.headline,
      totalCal: oracleDraft.totalCalories,
      totalP: oracleDraft.totalProtein,
      totalC: oracleDraft.totalCarbs,
      totalF: oracleDraft.totalFat,
      items: oracleDraft.items,
      oracleNotes: oracleDraft.guruCommentary,
    });
    setOracleDraft(null);
    setNlpInput("");
    haptics.success();
  };

  return (
    <Refreshable onRefresh={refreshTrackingHistory}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.bgScreen }]}
        contentContainerStyle={[styles.content, { paddingBottom: 60 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* 1. DAILY MACRO TARGETS */}
        <View style={[styles.macroCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
          <View style={styles.macroHeader}>
            <Text style={[styles.macroTitle, { color: colors.textPrimary }]}>Daily Targets</Text>
            <Text style={[styles.macroRemaining, { color: colors.energy }]}>
              {Math.max(0, dailyTargets.calories - totalCalories)} kcal left
            </Text>
          </View>
          <View style={styles.ringsRow}>
            <View style={styles.macroCol}>
              <Text style={[styles.ringVal, { color: colors.energy }]}>{totalCalories}</Text>
              <View style={[styles.progBarTrack, { backgroundColor: colors.borderColor }]}>
                <View
                  style={[
                    styles.progBarFill,
                    {
                      width: `${Math.min(100, (totalCalories / dailyTargets.calories) * 100)}%`,
                      ...satin,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.ringLabel, { color: colors.textMuted }]}>Calories ({dailyTargets.calories})</Text>
            </View>
            <View style={styles.macroCol}>
              <Text style={[styles.ringVal, { color: colors.textPrimary }]}>{totalProtein}g</Text>
              <View style={[styles.progBarTrack, { backgroundColor: colors.borderColor }]}>
                <View
                  style={[
                    styles.progBarFill,
                    {
                      width: `${Math.min(100, (totalProtein / dailyTargets.protein) * 100)}%`,
                      backgroundColor: "#3B82F6",
                    },
                  ]}
                />
              </View>
              <Text style={[styles.ringLabel, { color: colors.textMuted }]}>Protein ({dailyTargets.protein}g)</Text>
            </View>
            <View style={styles.macroCol}>
              <Text style={[styles.ringVal, { color: colors.textPrimary }]}>{totalCarbs}g</Text>
              <View style={[styles.progBarTrack, { backgroundColor: colors.borderColor }]}>
                <View
                  style={[
                    styles.progBarFill,
                    { width: `${Math.min(100, (totalCarbs / dailyTargets.carbs) * 100)}%`, backgroundColor: "#10B981" },
                  ]}
                />
              </View>
              <Text style={[styles.ringLabel, { color: colors.textMuted }]}>Carbs ({dailyTargets.carbs}g)</Text>
            </View>
            <View style={styles.macroCol}>
              <Text style={[styles.ringVal, { color: colors.textPrimary }]}>{totalFat}g</Text>
              <View style={[styles.progBarTrack, { backgroundColor: colors.borderColor }]}>
                <View
                  style={[
                    styles.progBarFill,
                    { width: `${Math.min(100, (totalFat / dailyTargets.fat) * 100)}%`, backgroundColor: "#F59E0B" },
                  ]}
                />
              </View>
              <Text style={[styles.ringLabel, { color: colors.textMuted }]}>Fat ({dailyTargets.fat}g)</Text>
            </View>
          </View>
        </View>

        {/* 2. ORACLE */}
        <View style={[styles.oracleBox, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
          <View style={styles.oracleTop}>
            <View style={[styles.oracleBadge, { backgroundColor: colors.accentMuted }]}>
              <Sparkles size={13} color={colors.accent} fill={colors.accent} />
              <Text style={[styles.oracleBadgeText, { color: colors.accent }]}>AI estimate</Text>
            </View>
          </View>

          <Text style={[styles.oracleInstruct, { color: colors.textPrimary }]}>
            Describe what you ate and we'll estimate the calories and macros.
          </Text>

          <View style={styles.oracleInputRow}>
            <TextInput
              style={[
                styles.oracleInput,
                { backgroundColor: colors.bgCardSecondary, color: colors.textPrimary, borderColor: colors.borderColor },
              ]}
              placeholder="e.g. 3 eggs, 2 toast with butter, latte"
              placeholderTextColor={colors.textMuted}
              value={nlpInput}
              onChangeText={setNlpInput}
              onSubmitEditing={handleAskOracle}
            />
            <TouchableOpacity onPress={handleAskOracle} disabled={isAnalyzing} style={styles.askOracleBtn}>
              {isAnalyzing ? (
                <ActivityIndicator size="small" color={SATIN_INK} />
              ) : (
                <Sparkles size={18} color={SATIN_INK} />
              )}
            </TouchableOpacity>
          </View>

          {oracleDraft && (
            <MealEstimateCard
              draft={oracleDraft}
              onLog={handleCommitOracleMeal}
              onLogManual={handleLogManual}
              onDiscard={() => setOracleDraft(null)}
            />
          )}
        </View>

        {/* 3. HYDRATION QUICK LOG */}
        <HydrationCard />

        {/* 4. TODAY'S MEAL DIARY */}
        <View style={[styles.foodHistoryList, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
          <View style={styles.historyHeader}>
            <Text style={[styles.historyTitle, { color: colors.textPrimary }]}>Meals ({foodMeals.length})</Text>
            {foodMeals.length > 0 && (
              <TouchableOpacity onPress={confirmClear} style={styles.clearLogsBtn}>
                <Trash2 size={12} color="#EF4444" />
                <Text style={[styles.clearLogsText, { color: "#EF4444" }]}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>

          {foodMeals.map((item) => (
            <View key={item.id} style={[styles.foodItemCard, { borderBottomColor: colors.borderLight }]}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={[styles.foodName, { color: colors.textPrimary }]}>{item.name}</Text>
                <Text style={[styles.foodMacros, { color: colors.textSecondary }]}>
                  P: {item.totalP}g • C: {item.totalC}g • F: {item.totalF}g
                </Text>
                {item.oracleNotes && (
                  <Text style={[styles.foodNotes, { color: colors.textMuted }]}>{item.oracleNotes}</Text>
                )}
              </View>
              <View style={{ alignItems: "flex-end", gap: 6 }}>
                <Text style={[styles.foodCals, { color: colors.energy }]}>{item.totalCal} kcal</Text>
                <TouchableOpacity onPress={() => deleteFoodMeal(item.id)}>
                  <Trash2 size={14} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </Refreshable>
  );
}
