import React from "react";
import { View, Text } from "react-native";
import type { PassRow } from "sodia-core";
import type { LiftSession } from "../../store/trackingTypes";
import { useThemeStore } from "../../theme/theme";
import { passStatusLabel } from "../../lib/passDisplay";
import { styles } from "./ProfileHub.styles";

function EmptyTab({ text }: { text: string }) {
  const { colors } = useThemeStore();
  return (
    <View style={styles.emptyLocker}>
      <Text style={[styles.emptyLockerText, { color: colors.textMuted }]}>{text}</Text>
    </View>
  );
}

/** Each session that set a personal best, with its heaviest set. */
export function PersonalBestsTab({ sessions }: { sessions: readonly LiftSession[] }) {
  const { colors } = useThemeStore();
  if (sessions.length === 0) {
    return (
      <View style={styles.trophyGrid}>
        <EmptyTab text="No personal bests yet. Beat a previous lift and it will be recorded here." />
      </View>
    );
  }
  return (
    <View style={styles.trophyGrid}>
      {sessions.map((session) => {
        const top = session.exercises
          .flatMap((exercise) => exercise.sets.map((set) => ({ ...set, name: exercise.name })))
          .reduce((best, set) => (set.weight > best.weight ? set : best));
        return (
          <View
            key={session.id}
            style={[styles.stampCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
          >
            <Text style={[styles.stampType, { color: colors.accent }]}>{top.name.toUpperCase()}</Text>
            <Text style={[styles.stampMetric, { color: colors.textPrimary }]}>
              {top.weight} KG × {top.reps}
            </Text>
            <Text style={[styles.stampSub, { color: colors.textSecondary }]}>
              {new Date(session.date).toLocaleDateString()}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** The member's passes and whether each is still active. */
export function PassesTab({ passes }: { passes: readonly PassRow[] }) {
  const { colors } = useThemeStore();
  return (
    <View style={styles.lockerList}>
      {passes.length === 0 ? (
        <EmptyTab text="No passes yet. Passes you buy appear here and in your wallet." />
      ) : (
        passes.map((p) => (
          <View
            key={p.id}
            style={[styles.lockerRow, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
          >
            <Text style={[styles.lockerPassType, { color: colors.textPrimary }]}>{p.pass_type}</Text>
            <Text style={[styles.lockerStatus, { color: colors.textMuted }]}>{passStatusLabel(p)}</Text>
          </View>
        ))
      )}
    </View>
  );
}
