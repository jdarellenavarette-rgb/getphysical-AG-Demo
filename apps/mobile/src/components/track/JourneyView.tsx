import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { Flame, TrendingUp } from "../../theme/icons";
import { dayStreak } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { useTrackingStore } from "../../store/trackingStore";
import { MemoryDetailModal, type JourneyMemoryItem } from "./MemoryDetailModal";
import { EmptyState } from "../common/EmptyState";
import { styles } from "./JourneyView.styles";
import { refreshTrackingHistory } from "../../services/trackingHistory";
import { Refreshable } from "../common/Refreshable";
import { MetalText } from "../prism/MetalText";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Rough energy cost of lifting: about 6.5 kcal a minute. */
const liftCalories = (durationSeconds: number): number => Math.round((durationSeconds / 60) * 6.5);

function formatDay(iso: string): string {
  const date = new Date(iso);
  if (date.toDateString() === new Date().toDateString()) return "Today";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function JourneyView() {
  const { colors } = useThemeStore();
  const { liftSessions, moveActivities, foodMeals } = useTrackingStore();
  const [showAllActivities, setShowAllActivities] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState<JourneyMemoryItem | null>(null);

  // Calories burned per day for the last seven days, ending today.
  const burnedEntries = [
    ...moveActivities.map((a) => ({ date: a.date, kcal: a.caloriesBurned })),
    ...liftSessions.map((l) => ({ date: l.date, kcal: liftCalories(l.durationSeconds) })),
  ];
  const today = new Date();
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(today);
    day.setDate(today.getDate() - (6 - i));
    const key = day.toDateString();
    const kcal = burnedEntries.filter((e) => new Date(e.date).toDateString() === key).reduce((s, e) => s + e.kcal, 0);
    return { label: DAY_LABELS[day.getDay()]!, kcal, isToday: i === 6 };
  });
  const weekBurned = week.reduce((s, d) => s + d.kcal, 0);
  const weekMax = Math.max(...week.map((d) => d.kcal), 1);
  const streak = dayStreak(
    burnedEntries.map((e) => e.date),
    today,
  );
  const weekSessions = burnedEntries.filter(
    (e) => today.getTime() - new Date(e.date).getTime() < 7 * 86_400_000,
  ).length;

  const memories: (JourneyMemoryItem & { date: string })[] = [
    ...moveActivities.map((m) => ({
      id: m.id,
      date: m.date,
      title: m.title,
      venue: `${m.distanceKm.toFixed(2)} km`,
      duration: `${Math.floor(m.durationSeconds / 60)} min`,
      time: formatDay(m.date),
      cals: `${m.caloriesBurned} kcal`,
      badge: m.sport.toUpperCase(),
    })),
    ...liftSessions.map((l) => ({
      id: l.id,
      date: l.date,
      title: l.title,
      venue: `${l.exercises[0]?.name || "Strength"} • ${l.totalVolumeKg.toLocaleString()} kg`,
      duration: `${Math.floor(l.durationSeconds / 60)} min`,
      time: formatDay(l.date),
      cals: `${liftCalories(l.durationSeconds)} kcal`,
      badge: "STRENGTH",
    })),
    ...foodMeals.map((f) => ({
      id: f.id,
      date: f.date,
      title: f.name,
      venue: `P ${f.totalP} g • C ${f.totalC} g • F ${f.totalF} g`,
      duration: `${f.items.length} ${f.items.length === 1 ? "item" : "items"}`,
      time: formatDay(f.date),
      cals: `${f.totalCal} kcal`,
      badge: "MEAL",
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const displayedMemories = showAllActivities ? memories : memories.slice(0, 4);

  return (
    <Refreshable onRefresh={refreshTrackingHistory}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.bgScreen }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[styles.heroCard, { backgroundColor: colors.bgCard, borderColor: colors.borderLight, borderWidth: 1 }]}
        >
          <View style={styles.heroTopRow}>
            <Text style={[styles.heroEyebrow, { color: colors.textMuted }]}>Last 7 days</Text>
            {streak > 0 ? (
              <View
                style={[styles.streakBadge, { backgroundColor: `${colors.energy}1F` }]}
                accessibilityLabel={`${streak}-day streak`}
              >
                <Flame size={13} color={colors.energy} fill={colors.energy} />
                <Text style={[styles.streakBadgeText, { color: colors.energy }]}>{streak}-day streak</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.calHeroBlock}>
            {colors.prism || colors.pearl ? (
              <MetalText style={styles.calValue} fontSize={40}>
                {weekBurned.toLocaleString()}
              </MetalText>
            ) : (
              <Text style={[styles.calValue, { color: colors.energy }]}>{weekBurned.toLocaleString()}</Text>
            )}
            <Text style={[styles.calUnit, { color: colors.textSecondary }]}> kcal burned</Text>
          </View>
          <Text style={[styles.calSublabel, { color: colors.textSecondary }]}>
            {weekSessions === 0
              ? "Log a workout or a run to start your week."
              : `${weekSessions} ${weekSessions === 1 ? "session" : "sessions"} this week`}
          </Text>

          <View style={styles.chartWrapper} accessibilityLabel="Calories burned per day this week">
            <View style={styles.barsContainer}>
              {week.map((day, i) => (
                <View key={`${day.label}_${i}`} style={styles.barColumn}>
                  <View style={[styles.barTrack, { backgroundColor: colors.bgCardSecondary }]}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${Math.round((day.kcal / weekMax) * 100)}%`,
                          backgroundColor: day.isToday ? colors.accent : colors.textMuted,
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.barDayText,
                      { color: day.isToday ? colors.accent : colors.textMuted },
                      day.isToday && { fontWeight: "700" },
                    ]}
                  >
                    {day.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>History</Text>
          {memories.length > 4 && (
            <TouchableOpacity
              onPress={() => setShowAllActivities(!showAllActivities)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
            >
              <Text style={[styles.viewAllText, { color: colors.accent }]}>
                {showAllActivities ? "Show less" : "View all"}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {memories.length === 0 && (
          <EmptyState
            compact
            icon={TrendingUp}
            title="No activity yet"
            body="Workouts, runs and meals you log will appear here."
          />
        )}

        <View style={styles.activitiesList}>
          {displayedMemories.map((act) => (
            <TouchableOpacity
              key={act.id}
              onPress={() => setSelectedMemory(act)}
              activeOpacity={0.8}
              style={[styles.activityCard, { backgroundColor: colors.bgCard, borderColor: colors.borderLight }]}
            >
              <View style={styles.actLeft}>
                <View style={[styles.actBadge, { backgroundColor: colors.bgCardSecondary }]}>
                  <Text style={[styles.actBadgeText, { color: colors.textPrimary }]}>{act.badge}</Text>
                </View>
                <Text style={[styles.actTitle, { color: colors.textPrimary }]}>{act.title}</Text>
                <Text style={[styles.actVenue, { color: colors.textSecondary }]}>{act.venue}</Text>
              </View>
              <View style={styles.actRight}>
                <Text style={[styles.actDuration, { color: colors.textSecondary }]}>{act.duration}</Text>
                <Text style={[styles.actTime, { color: colors.textMuted }]}>{act.time}</Text>
                <Text style={[styles.actCals, { color: colors.energy }]}>{act.cals}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <MemoryDetailModal visible={!!selectedMemory} item={selectedMemory} onClose={() => setSelectedMemory(null)} />
      </ScrollView>
    </Refreshable>
  );
}
