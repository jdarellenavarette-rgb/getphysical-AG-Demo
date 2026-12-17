import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { CircleCheck } from "lucide-react-native";
import type { MyCourtBooking } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { formatDayTime, formatTime } from "../../lib/manilaTime";
import { formatPhp } from "../../lib/passDisplay";

interface MyCourtBookingsProps {
  bookings: readonly MyCourtBooking[];
  courtNames: Record<string, string>;
  /** Resolves to null on success, or a message to show. */
  onCancel: (bookingId: string) => Promise<string | null>;
}

/** The member's own upcoming court bookings at this venue, each with a cancel. */
export function MyCourtBookings({ bookings, courtNames, onCancel }: MyCourtBookingsProps) {
  const { colors } = useThemeStore();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (bookings.length === 0) return null;

  const cancel = async (id: string) => {
    if (busyId) return;
    setBusyId(id);
    setError(null);
    setError(await onCancel(id));
    setBusyId(null);
  };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.header, { color: colors.textMuted }]}>YOUR BOOKINGS HERE</Text>
      {bookings.map((booking) => {
        const started = Date.parse(booking.starts_at) <= Date.now();
        return (
          <View key={booking.id} style={[styles.row, { borderColor: colors.borderColor }]}>
            <CircleCheck size={15} color={colors.accentGreen} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                {courtNames[booking.space_id] ?? "Court"} · {formatDayTime(booking.starts_at)} –{" "}
                {formatTime(booking.ends_at)}
              </Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>
                {booking.price_php ? `${formatPhp(booking.price_php)}, pay at the desk` : "Pay at the desk"}
              </Text>
            </View>
            {started ? null : (
              <TouchableOpacity
                onPress={() => void cancel(booking.id)}
                disabled={busyId !== null}
                style={styles.cancelBtn}
                accessibilityRole="button"
                accessibilityLabel="Cancel this court booking"
                accessibilityState={{ disabled: busyId !== null, busy: busyId === booking.id }}
              >
                {busyId === booking.id ? (
                  <ActivityIndicator color="#F87171" />
                ) : (
                  <Text style={styles.cancelText}>Cancel</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        );
      })}
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 14 },
  header: { fontSize: 10, fontWeight: "800", letterSpacing: 0.8, marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, paddingVertical: 8 },
  title: { fontSize: 13, fontWeight: "700" },
  meta: { fontSize: 11, marginTop: 2 },
  cancelBtn: { minHeight: 44, minWidth: 64, alignItems: "center", justifyContent: "center" },
  cancelText: { color: "#F87171", fontSize: 13, fontWeight: "800" },
  error: { color: "#F87171", fontSize: 12, lineHeight: 17, marginTop: 6 },
});
