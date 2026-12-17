import React from "react";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ChevronRight, FileText, LifeBuoy } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { LEGAL_LINKS } from "../../lib/appLinks";

/** Help and policies: report a problem to the GetPhysical team, and read the terms and privacy notice. */
export function SettingsHelpCard({ onReportProblem }: { onReportProblem: () => void }) {
  const { colors } = useThemeStore();
  const row = (label: string, Icon: typeof LifeBuoy, onPress: () => void, last = false) => (
    <TouchableOpacity
      key={label}
      onPress={onPress}
      style={[styles.row, !last && { borderBottomColor: colors.borderLight, borderBottomWidth: 1 }]}
      accessibilityRole="button"
    >
      <View style={styles.left}>
        <Icon size={15} color={colors.accent} />
        <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
      </View>
      <ChevronRight size={14} color="#71717A" />
    </TouchableOpacity>
  );
  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <Text style={styles.header}>HELP</Text>
      {row("Report a problem", LifeBuoy, onReportProblem)}
      {row("Terms of Service", FileText, () => void Linking.openURL(LEGAL_LINKS.terms))}
      {row("Privacy Notice", FileText, () => void Linking.openURL(LEGAL_LINKS.privacy), true)}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, borderWidth: 1 },
  header: { color: "#71717A", fontSize: 10, fontWeight: "800", letterSpacing: 0.8, marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48 },
  left: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { fontSize: 14, fontWeight: "700" },
});
