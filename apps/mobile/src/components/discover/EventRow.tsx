import React from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRecyclingState } from "@shopify/flash-list";
import { CalendarDays, CircleCheck } from "lucide-react-native";
import type { UpcomingEventRow } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { formatPhp } from "../../lib/passDisplay";
import { haptics } from "../../lib/haptics";

interface EventRowProps {
  event: UpcomingEventRow;
  /** Both resolve to null on success, or a message to show on the event. */
  onSignUp: (eventId: string, category: string | null) => Promise<string | null>;
  onCancel: (eventId: string) => Promise<string | null>;
  /** False for a guest: asks them to sign in and returns whether the action may go ahead. */
  requireAccount: () => boolean;
}

function formatWhen(startsAt: string): string {
  const date = new Date(startsAt);
  const day = date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `${day} · ${time}`;
}

/** One event: when, who runs it, what it costs, the places left, and the member's own sign-up. */
export function EventRow({ event, onSignUp, onCancel, requireAccount }: EventRowProps) {
  const { colors } = useThemeStore();
  // The list reuses row views, so what a row remembers is reset when it is handed a different event.
  const [category, setCategory] = useRecyclingState<string | null>(event.my_category, [event.id]);
  const [busy, setBusy] = useRecyclingState(false, [event.id]);
  const [confirmingCancel, setConfirmingCancel] = useRecyclingState(false, [event.id]);
  const [error, setError] = useRecyclingState<string | null>(null, [event.id]);

  const signedUp = event.my_status === "REGISTERED";
  const full = event.places_left === 0 && !signedUp;
  const needsCategory = event.categories.length > 0;
  const fee = event.entry_fee_php;

  const act = async (kind: "signUp" | "cancel") => {
    // One request at a time: a second tap must not take a second place.
    if (busy) return;
    if (!requireAccount()) return;
    if (kind === "signUp" && needsCategory && !category) {
      haptics.warning();
      setError("Choose a category first.");
      return;
    }
    setBusy(true);
    setError(null);
    const failure = kind === "signUp" ? await onSignUp(event.id, category) : await onCancel(event.id);
    setBusy(false);
    setConfirmingCancel(false);
    if (failure) {
      haptics.warning();
      setError(failure);
    } else if (kind === "signUp") haptics.success();
  };

  const facts = [
    fee && fee > 0 ? `Entry ${formatPhp(fee)}, paid to the organizer` : "Free to join",
    event.places_left === null
      ? null
      : full
        ? "Full"
        : `${event.places_left} place${event.places_left === 1 ? "" : "s"} left`,
  ].filter(Boolean);

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{event.title}</Text>
      <View style={styles.whenRow}>
        <CalendarDays size={13} color={colors.accent} />
        <Text style={[styles.when, { color: colors.textPrimary }]}>{formatWhen(event.starts_at)}</Text>
      </View>
      <Text style={[styles.meta, { color: colors.textSecondary }]}>
        {[event.host_name, event.sport].filter(Boolean).join(" · ")}
      </Text>
      {event.description ? (
        <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={3}>
          {event.description}
        </Text>
      ) : null}
      <Text style={[styles.meta, { color: colors.textMuted }]}>{facts.join(" · ")}</Text>

      {needsCategory && !signedUp && !full ? (
        <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Category">
          {event.categories.map((name) => {
            const selected = name === category;
            return (
              <TouchableOpacity
                key={name}
                onPress={() => {
                  haptics.tap();
                  setCategory(name);
                  setError(null);
                }}
                style={[
                  styles.chip,
                  { borderColor: selected ? colors.accent : colors.borderColor },
                  selected && { backgroundColor: colors.accentMuted },
                ]}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.chipText, { color: selected ? colors.accent : colors.textPrimary }]}>{name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      {signedUp ? (
        <>
          <View style={styles.signedUpRow}>
            <CircleCheck size={15} color={colors.accentGreen} />
            <Text style={[styles.signedUpText, { color: colors.accentGreen }]}>
              You're signed up{event.my_category ? ` · ${event.my_category}` : ""}
            </Text>
          </View>
          {confirmingCancel ? (
            <View style={styles.actions}>
              <TouchableOpacity
                onPress={() => setConfirmingCancel(false)}
                disabled={busy}
                style={[styles.btn, { borderColor: colors.borderColor }]}
                accessibilityRole="button"
              >
                <Text style={[styles.btnText, { color: colors.textPrimary }]}>Keep my place</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => void act("cancel")}
                disabled={busy}
                style={[styles.btn, styles.btnDanger, busy && styles.dim]}
                accessibilityRole="button"
                accessibilityState={{ disabled: busy, busy }}
              >
                {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.btnTextLight}>Give it up</Text>}
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => setConfirmingCancel(true)}
              style={styles.linkBtn}
              accessibilityRole="button"
              accessibilityLabel={`Cancel your sign-up for ${event.title}`}
            >
              <Text style={styles.linkDanger}>Cancel sign-up</Text>
            </TouchableOpacity>
          )}
        </>
      ) : (
        <TouchableOpacity
          onPress={() => void act("signUp")}
          disabled={busy || full}
          style={[
            styles.btn,
            styles.btnWide,
            { backgroundColor: colors.accent, borderColor: colors.accent },
            (busy || full) && styles.dim,
          ]}
          accessibilityRole="button"
          accessibilityState={{ disabled: busy || full, busy }}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.btnTextLight}>{full ? "Full" : "Sign up"}</Text>
          )}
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
  title: { fontSize: 16, fontWeight: "800" },
  whenRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  when: { fontSize: 13, fontWeight: "700" },
  meta: { fontSize: 12, lineHeight: 17, marginTop: 4 },
  description: { fontSize: 13, lineHeight: 18, marginTop: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  chip: { minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderRadius: 22, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: "700" },
  signedUpRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 },
  signedUpText: { fontSize: 13, fontWeight: "800" },
  actions: { flexDirection: "row", gap: 10, marginTop: 10 },
  btn: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  btnWide: { flex: 0, marginTop: 12 },
  btnDanger: { backgroundColor: "#DC2626", borderColor: "#DC2626" },
  btnText: { fontSize: 13, fontWeight: "800" },
  btnTextLight: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  dim: { opacity: 0.6 },
  linkBtn: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center", paddingRight: 16 },
  linkDanger: { color: "#F87171", fontSize: 13, fontWeight: "800" },
  error: { color: "#F87171", fontSize: 12, lineHeight: 17, marginTop: 8 },
});
