import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Modal } from "../common/Modal";
import { Award, Flame } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK } from "../../theme/brand";
import { SheetBackdrop } from "../common/SheetParts";
import { styles } from "./LiftTracker.styles";

/** The rest countdown between sets, adjustable in 15-second steps. */
export function RestTimerCard({ seconds, onChange }: { seconds: number; onChange: (seconds: number) => void }) {
  const { colors } = useThemeStore();
  return (
    <View style={[styles.circularTimerCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <Text style={[styles.restTitle, { color: colors.textMuted }]}>Rest</Text>
      <View style={styles.timerRingRow}>
        <TouchableOpacity
          onPress={() => onChange(Math.max(0, seconds - 15))}
          style={[styles.timerAdjustBtn, { backgroundColor: colors.bgInput }]}
        >
          <Text style={[styles.timerAdjustText, { color: colors.textPrimary }]}>-15s</Text>
        </TouchableOpacity>
        <View style={[styles.circularClock, { borderColor: colors.accent, backgroundColor: colors.accentMuted }]}>
          <Text style={[styles.secondsBig, { color: colors.textPrimary }]}>{seconds}</Text>
          <Text style={[styles.secondsLabel, { color: colors.textMuted }]}>sec</Text>
        </View>
        <TouchableOpacity
          onPress={() => onChange(seconds + 15)}
          style={[styles.timerAdjustBtn, { backgroundColor: colors.bgInput }]}
        >
          <Text style={[styles.timerAdjustText, { color: colors.textPrimary }]}>+15s</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => onChange(0)} style={styles.skipBtn}>
        <Text style={[styles.skipText, { color: colors.textMuted }]}>Skip rest</Text>
      </TouchableOpacity>
    </View>
  );
}

interface FinishWorkoutModalProps {
  visible: boolean;
  completedSets: number;
  totalVolumeKg: number;
  onSave: (shareToFeed: boolean) => void;
  onKeepTraining: () => void;
  onDiscard: () => void;
}

/** Save (and optionally share), keep training, or discard. */
export function FinishWorkoutModal({
  visible,
  completedSets,
  totalVolumeKg,
  onSave,
  onKeepTraining,
  onDiscard,
}: FinishWorkoutModalProps) {
  const { colors } = useThemeStore();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onKeepTraining}>
      <View style={styles.modalOverlay}>
        {/* Tapping outside is the same as "Keep Training": nothing is lost. */}
        <SheetBackdrop onPress={onKeepTraining} />
        <View style={[styles.finishSummaryCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
          <Award size={44} color={colors.accent} />
          <Text style={[styles.finishModalTitle, { color: colors.textPrimary }]}>Finish Workout</Text>
          <Text style={[styles.finishModalSubtitle, { color: colors.textMuted }]}>
            {completedSets === 0
              ? "Tick at least one set to save this workout."
              : `${completedSets} sets completed • ${totalVolumeKg.toLocaleString()} kg total volume`}
          </Text>
          {completedSets > 0 && (
            <>
              <TouchableOpacity onPress={() => onSave(true)} style={styles.shareFeedBtn} accessibilityRole="button">
                <Flame size={18} color={SATIN_INK} style={{ marginRight: 8 }} />
                <Text style={styles.shareFeedText}>Save & Share to Feed</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => onSave(false)} style={styles.saveQuietlyBtn} accessibilityRole="button">
                <Text style={[styles.saveQuietlyText, { color: colors.textPrimary }]}>Save Privately</Text>
              </TouchableOpacity>
            </>
          )}
          <TouchableOpacity onPress={onKeepTraining} style={styles.saveQuietlyBtn} accessibilityRole="button">
            <Text style={[styles.saveQuietlyText, { color: colors.textMuted }]}>Keep Training</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onDiscard} style={styles.saveQuietlyBtn} accessibilityRole="button">
            <Text style={[styles.saveQuietlyText, { color: "#F87171" }]}>Discard Workout</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
