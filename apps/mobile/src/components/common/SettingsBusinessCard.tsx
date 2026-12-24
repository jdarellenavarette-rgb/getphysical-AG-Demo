import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Briefcase, ChevronRight } from "../../theme/icons";
import { WORKSPACES, roleLabel, type Workplace } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { useLoaded } from "../../hooks/useLoaded";
import { loadWorkplaces } from "../../services/workspaceService";

/**
 * The businesses this person works at, each opening its workspace. Shown only to people on a
 * business's team; members who work nowhere see nothing here.
 */
export function SettingsBusinessCard({
  enabled,
  onOpenWorkplace,
}: {
  enabled: boolean;
  onOpenWorkplace: (workplace: Workplace) => void;
}) {
  const { colors } = useThemeStore();
  const { state, refresh } = useLoaded(loadWorkplaces, "workplaces", enabled);
  if (state.status === "loading" || (state.status === "ready" && state.data.length === 0)) return null;

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <View style={styles.header}>
        <Briefcase size={15} color={colors.textMuted} />
        <Text style={[styles.headerText, { color: colors.textMuted }]}>Your businesses</Text>
      </View>
      {state.status === "error" ? (
        <TouchableOpacity onPress={refresh} style={styles.row} accessibilityRole="button">
          <Text style={[styles.detail, { color: colors.textMuted }]}>Couldn't load your businesses. Tap to retry.</Text>
        </TouchableOpacity>
      ) : (
        state.data.map((workplace, index) => (
          <TouchableOpacity
            key={workplace.facilityId}
            onPress={() => onOpenWorkplace(workplace)}
            style={[styles.row, index > 0 && { borderTopColor: colors.borderLight, borderTopWidth: 1 }]}
            accessibilityRole="button"
            accessibilityLabel={`Open ${workplace.name} in ${WORKSPACES[workplace.kind].product}`}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                {workplace.name}
              </Text>
              <Text style={[styles.detail, { color: colors.textMuted }]}>
                {WORKSPACES[workplace.kind].product} · {roleLabel(workplace.role)}
              </Text>
            </View>
            <ChevronRight size={14} color={colors.textMuted} />
          </TouchableOpacity>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, borderWidth: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  headerText: { fontSize: 10, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56 },
  name: { fontSize: 14, fontWeight: "600" },
  detail: { fontSize: 12, marginTop: 2 },
});
