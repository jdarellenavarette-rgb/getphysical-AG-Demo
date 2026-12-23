import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, TextInput } from "react-native";
import { Plus, Minus, Timer } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { useFeedStore } from "../../store/feedStore";
import { useTrackingStore, type LoggedSet, type ProgramExercise } from "../../store/trackingStore";
import { BLANK_SETS, useLiftSessionStore } from "../../store/liftSessionStore";
import { LiftLaunchpadView } from "./LiftLaunchpadView";
import { SetRow, SetTableHeader } from "./SetRow";
import { haptics } from "../../lib/haptics";
import { showAlert } from "../../lib/alerts";
import { styles } from "./LiftTracker.styles";
import { FinishWorkoutModal, RestTimerCard } from "./LiftTrackerParts";
import { satin } from "../../theme/brand";

const REST_SECONDS = 90;

const formatClock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function LiftTracker() {
  const { colors } = useThemeStore();
  const addPost = useFeedStore((state) => state.addPost);
  const { liftSessions, saveLiftSession } = useTrackingStore();

  const {
    isTraining,
    workoutTitle,
    exerciseName: activeExerciseName,
    sets,
    startedAt,
    restUntil,
    sessionId,
    setWorkoutTitle,
    setExerciseName: setActiveExerciseName,
    setSets,
    setRestUntil,
    start,
    end,
  } = useLiftSessionStore();
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);

  // One tick a second redraws the clocks; the times themselves come from timestamps.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isTraining) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isTraining]);

  const elapsedSeconds = startedAt ? Math.max(0, Math.round((now - startedAt) / 1000)) : 0;
  const restSeconds = restUntil ? Math.max(0, Math.round((restUntil - now) / 1000)) : 0;
  const setRestSeconds = (seconds: number) => setRestUntil(seconds > 0 ? Date.now() + seconds * 1000 : null);

  const toggleSet = (idx: number) => {
    const completing = !sets[idx]?.isCompleted;
    if (completing) {
      haptics.impact();
      setRestSeconds(REST_SECONDS);
    }
    setSets((prev) => prev.map((s, i) => (i === idx ? { ...s, isCompleted: !s.isCompleted } : s)));
  };

  const updateSet = (idx: number, patch: Partial<Pick<LoggedSet, "weight" | "reps">>) => {
    setSets((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };
  const addSet = () => {
    haptics.tap();
    setSets((prev) => {
      const last = prev[prev.length - 1];
      return [
        ...prev,
        { setNumber: prev.length + 1, weight: last?.weight ?? 60, reps: last?.reps ?? 5, isCompleted: false },
      ];
    });
  };
  const removeLastSet = () => setSets((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));

  const completedSets = sets.filter((s) => s.isCompleted);
  const totalVolumeKg = completedSets.reduce((sum, s) => sum + s.weight * s.reps, 0);

  const endSession = () => {
    setIsFinishModalOpen(false);
    end();
  };

  const confirmDiscard = () => {
    showAlert("Discard this workout?", "Nothing from this session will be saved.", [
      { text: "Keep training", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: endSession },
    ]);
  };

  const handleFinishSession = (shareToFeed = false) => {
    const topSet = completedSets.reduce<LoggedSet | null>(
      (best, s) => (!best || s.weight > best.weight ? s : best),
      null,
    );
    if (!topSet) return;

    // A PR is a heavier completed set than any earlier session of the same exercise.
    const exerciseKey = activeExerciseName.trim().toLowerCase();
    const previousBest = liftSessions
      .flatMap((session) => session.exercises)
      .filter((exercise) => exercise.name.trim().toLowerCase() === exerciseKey)
      .flatMap((exercise) => exercise.sets)
      .filter((set) => set.isCompleted)
      .reduce((best, set) => Math.max(best, set.weight), 0);
    const isPR = previousBest > 0 && topSet.weight > previousBest;

    const title = workoutTitle.trim() || "Workout";
    const exerciseName = activeExerciseName.trim() || "Exercise";

    saveLiftSession({
      title,
      durationSeconds: elapsedSeconds,
      exercises: [{ id: `ex_${Date.now()}`, name: exerciseName, sets: completedSets }],
      totalVolumeKg,
      totalSets: completedSets.length,
      isPR,
    });

    if (shareToFeed) {
      addPost(
        `${title}: ${completedSets.length} sets, ${totalVolumeKg.toLocaleString()} kg total volume.${isPR ? " New personal best!" : ""}`,
        undefined,
        {
          id: `stamp_lift_${Date.now()}`,
          type: "lift",
          title: `${exerciseName} top set`,
          primaryMetric: `${topSet.weight} kg × ${topSet.reps}`,
          isVerified: false,
          isPR,
        },
      );
    }

    haptics.success();
    endSession();
    showAlert("Workout saved", "Your session is in your training history.");
  };

  const handleStartWorkout = (title?: string, exercises?: ProgramExercise[]) => {
    const first = exercises?.[0];
    const plannedSets = first
      ? Array.from({ length: first.sets }, (_, i) => ({
          setNumber: i + 1,
          weight: first.weightKg,
          reps: first.reps,
          isCompleted: false,
        }))
      : BLANK_SETS;
    haptics.impact();
    start(title, first?.name, plannedSets);
  };

  if (!isTraining) {
    return (
      <LiftLaunchpadView
        workoutTitle={workoutTitle}
        setWorkoutTitle={setWorkoutTitle}
        onStartTraining={handleStartWorkout}
        liftSessions={liftSessions}
      />
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bgScreen }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <TextInput
            style={[styles.titleInput, { color: colors.textPrimary }]}
            value={workoutTitle}
            onChangeText={setWorkoutTitle}
            placeholder="Workout name"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Workout name"
          />
          <View style={styles.timerRow}>
            <Timer size={14} color={colors.accentGreen} />
            <Text style={[styles.timerText, { color: colors.accentGreen }]}>{formatClock(elapsedSeconds)}</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => setIsFinishModalOpen(true)}
          style={[styles.finishButton, satin]}
          accessibilityRole="button"
        >
          <Text style={styles.finishText}>Finish</Text>
        </TouchableOpacity>
      </View>

      {restSeconds > 0 && <RestTimerCard seconds={restSeconds} onChange={setRestSeconds} />}

      <View style={[styles.exerciseCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
        <TextInput
          style={[styles.exerciseNameInput, { color: colors.textPrimary }]}
          value={activeExerciseName}
          onChangeText={setActiveExerciseName}
          placeholder="Exercise name"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Exercise name"
        />

        <SetTableHeader />
        <View style={styles.setGrid}>
          {sets.map((set, idx) => (
            <SetRow
              key={`${sessionId}_${set.setNumber}`}
              set={set}
              onChange={(patch) => updateSet(idx, patch)}
              onToggle={() => toggleSet(idx)}
            />
          ))}
        </View>

        <View style={styles.setActions}>
          <TouchableOpacity onPress={addSet} style={styles.addSetBtn} accessibilityRole="button">
            <Plus size={16} color={colors.accent} />
            <Text style={[styles.addSetText, { color: colors.accent }]}>Add set</Text>
          </TouchableOpacity>
          {sets.length > 1 && (
            <TouchableOpacity onPress={removeLastSet} style={styles.addSetBtn} accessibilityRole="button">
              <Minus size={16} color={colors.textMuted} />
              <Text style={[styles.addSetText, { color: colors.textMuted }]}>Remove last</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FinishWorkoutModal
        visible={isFinishModalOpen}
        completedSets={completedSets.length}
        totalVolumeKg={totalVolumeKg}
        onSave={handleFinishSession}
        onKeepTraining={() => setIsFinishModalOpen(false)}
        onDiscard={confirmDiscard}
      />
    </ScrollView>
  );
}
