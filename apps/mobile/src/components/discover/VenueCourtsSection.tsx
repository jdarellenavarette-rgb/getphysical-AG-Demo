import React, { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { CloudOff, LogIn } from "../../theme/icons";
import { courtPrice, freeCourtStarts, manilaDays } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { useCourtDay } from "../../hooks/useCourtDay";
import { useRequireAccount } from "../../hooks/useRequireAccount";
import { formatDay, formatTime } from "../../lib/manilaTime";
import { formatPhp } from "../../lib/passDisplay";
import { haptics } from "../../lib/haptics";
import { ChoiceChips } from "../common/ChoiceChips";
import { MyCourtBookings } from "./MyCourtBookings";
import { SATIN_INK, satin } from "../../theme/brand";

const LENGTHS = [
  { value: 60, label: "1 hour" },
  { value: 90, label: "1½ hours" },
  { value: 120, label: "2 hours" },
] as const;

/** Book a court at a club that takes bookings in the app. Paid at the desk; the price is the club's own rate. */
export function VenueCourtsSection({ facilityId, visible }: { facilityId: string; visible: boolean }) {
  const { colors } = useThemeStore();
  const requireAccount = useRequireAccount();
  const days = useMemo(() => manilaDays(new Date(), 7), []);
  const [day, setDay] = useState(days[0]!);
  const [courtId, setCourtId] = useState<string | null>(null);
  const [minutes, setMinutes] = useState<number>(60);
  const [start, setStart] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const { state, retry, book, cancel } = useCourtDay(facilityId, day, visible);

  const ready = state.status === "ready" && state.data.availability.open ? state.data.availability : null;
  const court = ready?.courts.find((c) => c.id === courtId) ?? ready?.courts[0] ?? null;
  const starts = court ? freeCourtStarts(day, court.taken, minutes, new Date()) : [];
  const chosen = start && starts.includes(start) ? start : null;
  const price =
    court && chosen
      ? courtPrice(court, chosen, minutes, { start: ready!.peak_start_hour, end: ready!.peak_end_hour })
      : null;
  const courtNames = Object.fromEntries((ready?.courts ?? []).map((c) => [c.id, c.name]));

  // A club that turned app booking off, or has no courts, shows nothing.
  if (state.status === "ready" && (!ready || ready.courts.length === 0)) return null;

  const submit = async () => {
    if (busy || !court || !chosen) return;
    setBusy(true);
    setMessage(null);
    const failure = await book(court.id, chosen, minutes);
    setBusy(false);
    if (failure) {
      haptics.warning();
      setMessage({ ok: false, text: failure });
    } else {
      haptics.success();
      setStart(null);
      setMessage({ ok: true, text: "Booked. Pay at the desk when you arrive." });
    }
  };

  const box = { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor };
  return (
    <View style={styles.section}>
      <Text style={[styles.header, { color: colors.textMuted }]}>Book a court</Text>
      {state.status === "signed_out" ? (
        <View style={[styles.messageBox, box]}>
          <LogIn size={20} color={colors.accent} />
          <Text style={[styles.messageText, { color: colors.textSecondary }]}>Sign in to see free times and book.</Text>
          <TouchableOpacity
            onPress={() => requireAccount("book a court")}
            style={styles.retryBtn}
            accessibilityRole="button"
          >
            <Text style={[styles.retryText, { color: colors.accent }]}>Sign in</Text>
          </TouchableOpacity>
        </View>
      ) : state.status === "error" ? (
        <View style={[styles.messageBox, box]}>
          <CloudOff size={20} color={colors.textMuted} />
          <Text style={[styles.messageText, { color: colors.textSecondary }]}>
            Couldn't load free times. {state.message}
          </Text>
          <TouchableOpacity onPress={retry} style={styles.retryBtn} accessibilityRole="button">
            <Text style={[styles.retryText, { color: colors.accent }]}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.card, box]}>
          <ChoiceChips
            label="Day"
            options={days.map((d, i) => ({ value: d, label: i === 0 ? "Today" : formatDay(d) }))}
            selected={day}
            onSelect={(d) => {
              setDay(d);
              setStart(null);
              setMessage(null);
            }}
          />
          {state.status === "loading" || !ready ? (
            <View
              accessibilityLabel="Loading free times"
              style={[styles.skeleton, { backgroundColor: colors.bgCard }]}
            />
          ) : (
            <>
              <ChoiceChips
                label="Court"
                options={ready.courts.map((c) => ({ value: c.id, label: c.sport ? `${c.name} · ${c.sport}` : c.name }))}
                selected={court?.id ?? null}
                onSelect={(id) => {
                  setCourtId(id);
                  setStart(null);
                }}
              />
              <ChoiceChips
                label="How long"
                options={LENGTHS}
                selected={minutes}
                onSelect={(m) => {
                  setMinutes(m);
                  setStart(null);
                }}
              />
              {starts.length === 0 ? (
                <Text style={[styles.note, { color: colors.textSecondary }]}>
                  No free times left on this court that day. Try another day or court.
                </Text>
              ) : (
                <ChoiceChips
                  label="Start time"
                  options={starts.map((s) => ({ value: s, label: formatTime(s) }))}
                  selected={chosen}
                  onSelect={setStart}
                />
              )}
              {chosen && court ? (
                <TouchableOpacity
                  onPress={() => void submit()}
                  disabled={busy}
                  style={[styles.bookBtn, satin, busy && styles.dim]}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: busy, busy }}
                >
                  {busy ? (
                    <ActivityIndicator color={SATIN_INK} />
                  ) : (
                    <Text style={styles.bookText}>
                      Book {formatTime(chosen)}
                      {price !== null ? ` · ${formatPhp(price)} at the desk` : ""}
                    </Text>
                  )}
                </TouchableOpacity>
              ) : null}
              {message ? (
                <Text
                  style={[styles.note, { color: message.ok ? colors.textSecondary : "#F87171" }]}
                  accessibilityRole="alert"
                >
                  {message.text}
                </Text>
              ) : null}
              <MyCourtBookings
                bookings={state.status === "ready" ? state.data.mine : []}
                courtNames={courtNames}
                onCancel={async (id) => {
                  setMessage(null);
                  return cancel(id);
                }}
              />
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 18 },
  header: { fontSize: 10, fontWeight: "700", marginBottom: 10 },
  card: { borderRadius: 14, borderWidth: 1, padding: 12 },
  skeleton: { height: 120, borderRadius: 12, opacity: 0.6 },
  note: { fontSize: 12, lineHeight: 17, marginTop: 4 },
  bookBtn: { minHeight: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 4 },
  bookText: { color: SATIN_INK, fontSize: 14, fontWeight: "700" },
  dim: { opacity: 0.6 },
  messageBox: { alignItems: "center", gap: 8, borderRadius: 14, borderWidth: 1, padding: 18 },
  messageText: { fontSize: 13, lineHeight: 18, textAlign: "center" },
  retryBtn: { minHeight: 44, justifyContent: "center", paddingHorizontal: 20 },
  retryText: { fontSize: 13, fontWeight: "700" },
});
