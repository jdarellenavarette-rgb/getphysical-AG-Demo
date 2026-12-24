import React, { useState } from "react";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ban, ChevronRight, EyeOff, FileText, LifeBuoy } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { LEGAL_LINKS } from "../../lib/appLinks";
import { BlockedPeopleModal } from "../safety/BlockedPeopleModal";
import { HiddenPostsModal } from "./HiddenPostsModal";
import { ActivityStatusRow } from "./ActivityStatusRow";

/** Help, safety and policies: report a problem, see who you blocked, and read the terms and privacy notice. */
export function SettingsHelpCard({
  onReportProblem,
  visible = true,
}: {
  onReportProblem: () => void;
  visible?: boolean;
}) {
  const { colors } = useThemeStore();
  const [blockedOpen, setBlockedOpen] = useState(false);
  const [hiddenOpen, setHiddenOpen] = useState(false);
  const row = (label: string, Icon: typeof LifeBuoy, onPress: () => void, last = false) => (
    <TouchableOpacity
      key={label}
      onPress={onPress}
      style={[styles.row, !last && { borderBottomColor: colors.borderLight, borderBottomWidth: 1 }]}
      accessibilityRole="button"
    >
      <View style={styles.left}>
        <Icon size={18} color={colors.textPrimary} strokeWidth={1.75} />
        <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
      </View>
      <ChevronRight size={14} color={colors.textMuted} />
    </TouchableOpacity>
  );
  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <Text style={[styles.header, { color: colors.textMuted }]}>Privacy, help and safety</Text>
      <ActivityStatusRow visible={visible} />
      {row("Report a problem", LifeBuoy, onReportProblem)}
      {row("Blocked people", Ban, () => setBlockedOpen(true))}
      {row("Hidden posts", EyeOff, () => setHiddenOpen(true))}
      {row("Terms of Service", FileText, () => void Linking.openURL(LEGAL_LINKS.terms))}
      {row("Privacy Notice", FileText, () => void Linking.openURL(LEGAL_LINKS.privacy), true)}
      <Text style={[styles.credit, { color: colors.textMuted }]}>Icons: Solar by 480 Design, CC BY 4.0.</Text>
      <HiddenPostsModal visible={hiddenOpen} onClose={() => setHiddenOpen(false)} />
      <BlockedPeopleModal visible={blockedOpen} onClose={() => setBlockedOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, borderWidth: 1 },
  header: { fontSize: 10, fontWeight: "700", marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48 },
  left: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { fontSize: 14, fontWeight: "600" },
  credit: { fontSize: 11, marginTop: 10 },
});
