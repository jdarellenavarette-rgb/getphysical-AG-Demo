import React from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRecyclingState } from "@shopify/flash-list";
import type { MyCoachRow } from "sodia-core";
import { useMemberStore } from "../../store/memberStore";
import { useThemeStore } from "../../theme/theme";
import { Avatar } from "../common/Avatar";
import { haptics } from "../../lib/haptics";
import { SATIN_INK, satin } from "../../theme/brand";

type Busy = "accept" | "decline" | "end" | null;

/** One coach: an invitation to answer, or a coach the member works with and can stop working with. */
export function CoachRow({ coach }: { coach: MyCoachRow }) {
  const { colors } = useThemeStore();
  const answer = useMemberStore((state) => state.answerCoachInvite);
  const end = useMemberStore((state) => state.endCoaching);
  // The list reuses row views, so what a row remembers is reset when it is handed a different coach.
  const [busy, setBusy] = useRecyclingState<Busy>(null, [coach.coach_id]);
  const [confirmingEnd, setConfirmingEnd] = useRecyclingState(false, [coach.coach_id]);
  const [error, setError] = useRecyclingState<string | null>(null, [coach.coach_id]);
  const pending = coach.status === "PENDING";

  const run = async (kind: Exclude<Busy, null>) => {
    // One answer at a time: a second tap must not send a second, different answer.
    if (busy) return;
    setBusy(kind);
    setError(null);
    const failure = kind === "end" ? await end(coach.coach_id) : await answer(coach.coach_id, kind === "accept");
    // Declining and ending remove the row, so only an accepted or failed answer has anything left to update.
    if (!failure) {
      if (kind === "accept") {
        haptics.success();
        setBusy(null);
      }
      return;
    }
    haptics.warning();
    setBusy(null);
    setConfirmingEnd(false);
    setError(failure);
  };

  const button = (kind: Exclude<Busy, null>, label: string, primary: boolean) => (
    <TouchableOpacity
      onPress={() => void run(kind)}
      disabled={busy !== null}
      style={[
        styles.btn,
        { borderColor: primary ? colors.accent : colors.borderColor },
        primary && satin,
        busy !== null && { opacity: 0.6 },
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled: busy !== null, busy: busy === kind }}
    >
      {busy === kind ? (
        <ActivityIndicator color={primary ? SATIN_INK : colors.textPrimary} />
      ) : (
        <Text style={[styles.btnText, { color: primary ? SATIN_INK : colors.textPrimary }]}>{label}</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <View style={styles.headRow}>
        <Avatar uri={coach.avatar_url} name={coach.name} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
            {coach.name}
          </Text>
          <Text style={[styles.sentence, { color: colors.textSecondary }]}>
            {pending
              ? "Wants to coach you. If you accept, they can see the workouts you log."
              : "Your coach. They can see the workouts you log."}
          </Text>
        </View>
      </View>

      {pending ? (
        <View style={styles.actions}>
          {button("decline", "Decline", false)}
          {button("accept", "Accept", true)}
        </View>
      ) : confirmingEnd ? (
        <View style={[styles.confirmBox, { backgroundColor: colors.bgCardSecondary }]}>
          <Text style={[styles.sentence, { color: colors.textPrimary }]}>
            Stop working with {coach.name}? They will no longer see your workouts.
          </Text>
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={() => setConfirmingEnd(false)}
              disabled={busy !== null}
              style={[styles.btn, { borderColor: colors.borderColor }]}
              accessibilityRole="button"
            >
              <Text style={[styles.btnText, { color: colors.textPrimary }]}>Keep</Text>
            </TouchableOpacity>
            {button("end", "Stop", true)}
          </View>
        </View>
      ) : (
        <TouchableOpacity
          onPress={() => setConfirmingEnd(true)}
          style={styles.endBtn}
          accessibilityRole="button"
          accessibilityLabel={`Stop working with ${coach.name}`}
        >
          <Text style={styles.endText}>Stop working together</Text>
        </TouchableOpacity>
      )}

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 12 },
  headRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { fontSize: 15, fontWeight: "700" },
  sentence: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  btn: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  btnText: { fontSize: 13, fontWeight: "700" },
  confirmBox: { borderRadius: 12, padding: 12, marginTop: 10 },
  endBtn: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center", paddingRight: 16, marginTop: 4 },
  endText: { color: "#F87171", fontSize: 13, fontWeight: "700" },
  error: { color: "#F87171", fontSize: 12, lineHeight: 17, marginTop: 8 },
});
