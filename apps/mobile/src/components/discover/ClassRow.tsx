import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { CircleCheck, Clock } from "lucide-react-native";
import type { FacilityClassRow, MyClassBooking } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { formatDayTime, formatTime } from "../../lib/manilaTime";
import { formatPhp } from "../../lib/passDisplay";
import { haptics } from "../../lib/haptics";

interface ClassRowProps {
  session: FacilityClassRow;
  mine: MyClassBooking | undefined;
  /** Both resolve to null on success, or a message to show on the class. */
  onBook: (sessionId: string) => Promise<string | null>;
  onCancel: (bookingId: string) => Promise<string | null>;
  /** False for a guest: asks them to sign in and returns whether the action may go ahead. */
  requireAccount: () => boolean;
}

/** One class: when, who teaches it, how full, the price at the desk, and the member's own place. */
export function ClassRow({ session, mine, onBook, onCancel, requireAccount }: ClassRowProps) {
  const { colors } = useThemeStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const left = Math.max(session.capacity - session.booked, 0);
  const facts = [
    session.instructor,
    left > 0 ? `${left} place${left === 1 ? "" : "s"} left` : "Full · waitlist open",
    session.price_php && session.price_php > 0 ? `${formatPhp(session.price_php)}, pay at the desk` : "Free",
  ].filter(Boolean);

  const act = async () => {
    // One request at a time: a second tap must not take a second place.
    if (busy || !requireAccount()) return;
    setBusy(true);
    setError(null);
    const failure = mine ? await onCancel(mine.id) : await onBook(session.id);
    setBusy(false);
    if (failure) {
      haptics.warning();
      setError(failure);
    } else if (!mine) haptics.success();
  };

  const label = mine ? (mine.status === "BOOKED" ? "Cancel" : "Leave waitlist") : left > 0 ? "Book" : "Join waitlist";

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{session.title}</Text>
          <Text style={[styles.when, { color: colors.textPrimary }]}>
            {formatDayTime(session.starts_at)} – {formatTime(session.ends_at)}
          </Text>
          <Text style={[styles.meta, { color: colors.textMuted }]}>{facts.join(" · ")}</Text>
        </View>
        <TouchableOpacity
          onPress={() => void act()}
          disabled={busy}
          style={[
            styles.btn,
            mine
              ? { borderColor: colors.borderColor }
              : { backgroundColor: colors.accentSolid, borderColor: colors.accent },
            busy && styles.dim,
          ]}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${session.title}`}
          accessibilityState={{ disabled: busy, busy }}
        >
          {busy ? (
            <ActivityIndicator color={mine ? colors.textPrimary : "#FFFFFF"} />
          ) : (
            <Text style={[styles.btnText, { color: mine ? colors.textPrimary : "#FFFFFF" }]}>{label}</Text>
          )}
        </TouchableOpacity>
      </View>
      {mine ? (
        <View style={styles.mineRow}>
          {mine.status === "BOOKED" ? (
            <CircleCheck size={14} color={colors.accentGreen} />
          ) : (
            <Clock size={14} color="#F59E0B" />
          )}
          <Text style={[styles.mineText, { color: mine.status === "BOOKED" ? colors.accentGreen : "#F59E0B" }]}>
            {mine.status === "BOOKED"
              ? "You're booked in"
              : "You're on the waitlist. You'll get the place if someone cancels."}
          </Text>
        </View>
      ) : null}
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, borderWidth: 1, padding: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 14, fontWeight: "700" },
  when: { fontSize: 12, fontWeight: "600", marginTop: 3 },
  meta: { fontSize: 11, lineHeight: 16, marginTop: 3 },
  btn: {
    minHeight: 44,
    minWidth: 92,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { fontSize: 13, fontWeight: "700" },
  dim: { opacity: 0.6 },
  mineRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  mineText: { fontSize: 12, fontWeight: "600", flex: 1 },
  error: { color: "#F87171", fontSize: 12, lineHeight: 17, marginTop: 8 },
});
