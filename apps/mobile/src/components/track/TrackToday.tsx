import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { dayStreak } from "sodia-core";
import { ChevronRight } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { useTrackingStore } from "../../store/trackingStore";
import { manilaDate } from "../../lib/manilaTime";
import { MetalText } from "../prism/MetalText";
import { CalorieRing } from "./CalorieRing";
import { LiftMoveButton } from "./LiftMoveButton";

export type TrackScreen = "lift" | "move" | "food" | "journey";

/** Minutes of lifting burn about 6.5 kcal each, as in the trackers. */
const liftKcal = (seconds: number) => Math.round((seconds / 60) * 6.5);

/**
 * Track's home: today at a glance (calories eaten against the goal, streak, workouts, protein,
 * distance), then Lift | Move, Log a meal and Your journey, each opening its tracker.
 */
export function TrackToday({ onOpen, onEditGoal }: { onOpen: (screen: TrackScreen) => void; onEditGoal: () => void }) {
  const { colors } = useThemeStore();
  const { liftSessions, moveActivities, foodMeals, dailyTargets } = useTrackingStore();
  const today = manilaDate();
  const meals = foodMeals.filter((m) => manilaDate(m.date) === today);
  const lifts = liftSessions.filter((l) => manilaDate(l.date) === today);
  const moves = moveActivities.filter((a) => manilaDate(a.date) === today);
  const eaten = Math.round(meals.reduce((s, m) => s + m.totalCal, 0));
  const protein = Math.round(meals.reduce((s, m) => s + m.totalP, 0));
  const km = moves.reduce((s, a) => s + a.distanceKm, 0);
  const burnedDays = [...moveActivities.map((a) => a.date), ...liftSessions.map((l) => l.date)];
  const streak = dayStreak(burnedDays, new Date());
  const burned =
    moves.reduce((s, a) => s + a.caloriesBurned, 0) + lifts.reduce((s, l) => s + liftKcal(l.durationSeconds), 0);

  const tile = (label: string, value: string, extra?: string) => (
    <View key={label} style={[styles.tile, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <Text style={[styles.tileLabel, { color: colors.textMuted }]}>{label}</Text>
      {colors.prism || colors.pearl ? (
        <MetalText fontSize={28}>{value}</MetalText>
      ) : (
        <Text style={[styles.tileValue, { color: colors.textPrimary }]}>{value}</Text>
      )}
      {extra ? <Text style={[styles.tileExtra, { color: colors.textMuted }]}>{extra}</Text> : null}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.pad}>
        {colors.prism || colors.pearl ? (
          <MetalText fontSize={32} style={styles.title}>
            Today
          </MetalText>
        ) : (
          <Text style={[styles.title, { color: colors.textPrimary }]}>Today</Text>
        )}
      </View>
      <Text style={[styles.date, { color: colors.textSecondary }]}>
        {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
      </Text>

      <CalorieRing eaten={eaten} goal={dailyTargets.calories} onPress={onEditGoal} />

      <View style={styles.grid}>
        {tile("DAY STREAK", String(streak), streak === 1 ? "day" : "days")}
        {tile("WORKOUTS", String(lifts.length + moves.length), burned > 0 ? `${burned} kcal burned` : undefined)}
        {tile("PROTEIN", `${protein} g`, `of ${dailyTargets.protein} g`)}
        {tile("DISTANCE", `${km.toFixed(km >= 10 ? 1 : 2)} km`)}
      </View>

      <LiftMoveButton onLift={() => onOpen("lift")} onMove={() => onOpen("move")} />
      <TouchableOpacity
        onPress={() => onOpen("food")}
        style={[styles.outline, { borderColor: colors.borderColor }]}
        accessibilityRole="button"
      >
        <Text style={[styles.outlineText, { color: colors.textPrimary }]}>Log a meal</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => onOpen("journey")} style={styles.journey} accessibilityRole="button">
        <Text style={[styles.journeyText, { color: colors.textSecondary }]}>Your journey</Text>
        <ChevronRight size={14} color={colors.textSecondary} />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 18, paddingBottom: 120 },
  pad: { paddingHorizontal: 20 },
  title: { fontSize: 32, fontWeight: "800" },
  date: { fontSize: 14, paddingHorizontal: 20, marginTop: 2 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, paddingHorizontal: 16, marginBottom: 14 },
  tile: { width: "47.5%", flexGrow: 1, borderRadius: 16, borderWidth: 1, padding: 14 },
  tileLabel: { fontSize: 11, fontWeight: "600", letterSpacing: 0.4, marginBottom: 4 },
  tileValue: { fontSize: 28, fontWeight: "800" },
  tileExtra: { fontSize: 11, marginTop: 2 },
  outline: {
    marginHorizontal: 16,
    marginTop: 12,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineText: { fontSize: 16, fontWeight: "700" },
  journey: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 16 },
  journeyText: { fontSize: 14, fontWeight: "600" },
});
