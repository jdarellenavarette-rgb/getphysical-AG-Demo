import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, TextInput } from "react-native";
import { Dumbbell, Flame, Plus, ChevronRight, BookOpen } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK, satin } from "../../theme/brand";
import { useTrackingStore, type LiftSession, type ProgramDay, type ProgramExercise } from "../../store/trackingStore";
import { CreateProgramModal } from "./CreateProgramModal";
import { styles } from "./LiftLaunchpadView.styles";
import { refreshTrackingHistory } from "../../services/trackingHistory";
import { Refreshable } from "../common/Refreshable";

interface LiftLaunchpadViewProps {
  workoutTitle: string;
  setWorkoutTitle: (t: string) => void;
  onStartTraining: (title?: string, exercises?: ProgramExercise[]) => void;
  liftSessions: LiftSession[];
}

const BEST_LIFTS = [
  { name: "Deadlift", match: /deadlift/i },
  { name: "Bench", match: /bench/i },
  { name: "Squat", match: /squat/i },
];

/** Heaviest completed set across the person's own sessions for a lift. */
function bestWeightFor(sessions: readonly LiftSession[], match: RegExp): number {
  return sessions
    .flatMap((session) => session.exercises)
    .filter((exercise) => match.test(exercise.name))
    .flatMap((exercise) => exercise.sets)
    .filter((set) => set.isCompleted)
    .reduce((best, set) => Math.max(best, set.weight), 0);
}

export function LiftLaunchpadView({
  workoutTitle,
  setWorkoutTitle,
  onStartTraining,
  liftSessions,
}: LiftLaunchpadViewProps) {
  const { colors } = useThemeStore();
  const { savedPrograms } = useTrackingStore();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedProgId, setSelectedProgId] = useState<string>(savedPrograms[0]?.id ?? "");

  const activeProg = savedPrograms.find((p) => p.id === selectedProgId) ?? savedPrograms[0];

  const handleLaunchDay = (day: ProgramDay) => {
    onStartTraining(`${activeProg?.title ?? "Program"}: ${day.dayName}`, day.exercises);
  };

  return (
    <Refreshable onRefresh={refreshTrackingHistory}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.bgScreen }]}
        contentContainerStyle={styles.emptyContent}
      >
        <View style={styles.prHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Personal Bests</Text>
        </View>

        <View style={styles.prRingsRow}>
          {BEST_LIFTS.map((lift) => {
            const best = bestWeightFor(liftSessions, lift.match);
            return (
              <View key={lift.name} style={styles.prRingItem}>
                <View
                  style={[
                    styles.prRingCircle,
                    { backgroundColor: colors.bgCard, borderColor: best ? colors.accent : colors.borderColor },
                  ]}
                >
                  <Text style={[styles.prRingWeight, { color: best ? colors.textPrimary : colors.textMuted }]}>
                    {best || "—"}
                  </Text>
                  <Text style={styles.prRingUnit}>KG</Text>
                </View>
                <Text style={[styles.prRingLabel, { color: colors.textMuted }]}>{lift.name}</Text>
              </View>
            );
          })}
        </View>

        <View style={[styles.launchpadCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
          <Dumbbell size={28} color={colors.accent} style={{ marginBottom: 6 }} />
          <Text style={[styles.launchpadTitle, { color: colors.textPrimary }]}>Quick workout</Text>
          <TextInput
            style={[
              styles.customRoutineInput,
              { backgroundColor: colors.bgCardSecondary, color: colors.textPrimary, borderColor: colors.borderColor },
            ]}
            value={workoutTitle}
            onChangeText={setWorkoutTitle}
            placeholder="Workout name (optional)"
            placeholderTextColor={colors.textMuted}
          />
          <TouchableOpacity onPress={() => onStartTraining()} style={styles.startWorkoutButton}>
            <Flame size={16} color={SATIN_INK} style={{ marginRight: 6 }} />
            <Text style={styles.startWorkoutText}>Start Session</Text>
          </TouchableOpacity>
        </View>

        {/* Training Programs Vault */}
        <View style={styles.programsSectionHeader}>
          <View style={styles.headerLeft}>
            <BookOpen size={16} color={colors.accent} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Programs</Text>
          </View>
          <TouchableOpacity
            onPress={() => setIsCreateOpen(true)}
            style={[styles.createProgBtn, { backgroundColor: colors.accentMuted }]}
          >
            <Plus size={13} color={colors.accent} />
            <Text style={[styles.createProgText, { color: colors.accent }]}>New Program</Text>
          </TouchableOpacity>
        </View>

        {savedPrograms.length === 0 && (
          <Text style={[styles.emptyNote, { color: colors.textMuted }]}>
            No programs yet. Create one to plan your training days.
          </Text>
        )}

        {/* Program Selector Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.progTabsRow}
          contentContainerStyle={{ gap: 8 }}
        >
          {savedPrograms.map((prog) => {
            const isSelected = prog.id === activeProg?.id;
            return (
              <TouchableOpacity
                key={prog.id}
                onPress={() => setSelectedProgId(prog.id)}
                style={[
                  styles.progTabPill,
                  isSelected
                    ? [satin, { borderColor: "transparent" }]
                    : { backgroundColor: colors.bgCard, borderColor: colors.borderColor },
                ]}
              >
                <Text style={[styles.progTabTitle, { color: isSelected ? SATIN_INK : colors.textPrimary }]}>
                  {prog.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Active Program Card */}
        {activeProg && (
          <View style={[styles.activeProgCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
            <Text style={[styles.activeProgDesc, { color: colors.textMuted }]}>{activeProg.description}</Text>
            <View style={styles.daysList}>
              {activeProg.days.map((day) => (
                <TouchableOpacity
                  key={day.id}
                  onPress={() => handleLaunchDay(day)}
                  style={[
                    styles.dayItemRow,
                    { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.dayItemName, { color: colors.textPrimary }]}>{day.dayName}</Text>
                    <Text style={[styles.dayItemMeta, { color: colors.textMuted }]}>
                      {day.exercises.map((e) => e.name).join(" • ")}
                    </Text>
                  </View>
                  <View style={styles.launchDayBtn}>
                    <Text style={[styles.launchDayText, { color: colors.accent }]}>Start Day</Text>
                    <ChevronRight size={14} color={colors.accent} />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* History */}
        <View style={[styles.historyBox, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
          <Text style={[styles.historyHeaderTitle, { color: colors.textPrimary }]}>
            Workout History ({liftSessions.length})
          </Text>
          {liftSessions.length === 0 && (
            <Text style={[styles.emptyNote, { color: colors.textMuted }]}>
              No workouts yet. Finish a session and it will be saved here.
            </Text>
          )}
          {liftSessions.map((session) => (
            <View key={session.id} style={[styles.historyRow, { borderBottomColor: colors.borderColor }]}>
              <View>
                <Text style={[styles.historySessionTitle, { color: colors.textPrimary }]}>{session.title}</Text>
                <Text style={[styles.historySessionSub, { color: colors.textMuted }]}>
                  {session.exercises[0]?.name} • {session.totalSets} sets • {session.totalVolumeKg.toLocaleString()} kg
                  vol
                </Text>
              </View>
              {session.isPR && (
                <View style={styles.prBadge}>
                  <Text style={styles.prBadgeText}>PR</Text>
                </View>
              )}
            </View>
          ))}
        </View>

        <CreateProgramModal visible={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
      </ScrollView>
    </Refreshable>
  );
}
