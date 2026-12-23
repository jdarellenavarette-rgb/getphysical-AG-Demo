import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { FacilityRow } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { venueOpenNow } from "../../lib/venueDisplay";

/** How busy the venue is: people checked in during the last two hours, against its capacity, and its hours. */
export function VenueBusyMeter({ facility }: { facility: FacilityRow }) {
  const { colors } = useThemeStore();
  const inside = facility.inside_now_count ?? 0;
  const capacity = facility.max_capacity ?? 0;
  const fill = capacity > 0 ? inside / capacity : 0;
  const busyLabel = fill >= 0.8 ? "Very busy" : fill >= 0.5 ? "Getting busy" : "Not busy";

  return (
    <View style={[styles.box, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={[styles.dot, { backgroundColor: colors.textMuted }]} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>How busy</Text>
        </View>
        {capacity > 0 && (
          <Text style={[styles.counts, { color: colors.textSecondary }]}>
            {inside} / {capacity} people
          </Text>
        )}
      </View>
      <View style={[styles.track, { backgroundColor: colors.borderColor }]}>
        <View
          style={[styles.fill, { backgroundColor: colors.accent, width: `${Math.min(100, Math.round(fill * 100))}%` }]}
        />
      </View>
      <Text style={[styles.sub, { color: colors.textMuted }]}>
        {[
          capacity > 0 ? `${busyLabel} · checked in, last 2 hours` : `${inside} checked in, last 2 hours`,
          venueOpenNow(facility) ? "Open now" : "Closed now",
          facility.hours ? `Hours ${facility.hours}` : null,
        ]
          .filter(Boolean)
          .join(" • ") || "Opening hours not listed"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 14, padding: 12, marginTop: 14, borderWidth: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  title: { fontSize: 10, fontWeight: "700" },
  counts: { fontSize: 11, fontWeight: "700" },
  track: { height: 6, borderRadius: 3, marginTop: 8, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
  sub: { fontSize: 10, marginTop: 6 },
});
