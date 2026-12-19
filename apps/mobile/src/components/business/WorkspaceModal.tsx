import React from "react";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Modal } from "../common/Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, ExternalLink } from "lucide-react-native";
import { WORKSPACES, roleLabel, type Workplace } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { SUITE_URL } from "../../lib/appLinks";
import { ClubTodayList, CoachClientsList, GymDeskTools, OrganizerEventsList } from "./WorkspaceTools";

/** What each workspace does in the app; everything else is in the Business Suite on the web. */
function Tools({ workplace }: { workplace: Workplace }) {
  switch (workplace.kind) {
    case "GYM":
    case "STUDIO":
      // A coach working at a gym looks after clients; everyone else on the team works the door.
      return workplace.role === "COACH" ? <CoachClientsList /> : <GymDeskTools />;
    case "CLUB":
      return <ClubTodayList workplace={workplace} />;
    case "COACH":
      return <CoachClientsList />;
    case "ORGANIZER":
      return <OrganizerEventsList workplace={workplace} />;
  }
}

/** A business the person works at: its workspace's tools in the app, and the way to the full suite. */
export function WorkspaceModal({ workplace, onClose }: { workplace: Workplace | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const { colors } = useThemeStore();
  if (!workplace) return null;
  const workspace = WORKSPACES[workplace.kind];

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View {...edgeBack} style={[styles.container, { backgroundColor: colors.bgScreen }]}>
        <View
          style={[
            styles.topBar,
            { paddingTop: insets.top + 10, backgroundColor: colors.bgHeader, borderBottomColor: colors.borderColor },
          ]}
        >
          <TouchableOpacity onPress={onClose} style={styles.backBtn} accessibilityRole="button">
            <ArrowLeft size={20} color={colors.textPrimary} />
            <Text style={[styles.backText, { color: colors.textPrimary }]}>Back</Text>
          </TouchableOpacity>
          <View style={[styles.badge, { backgroundColor: colors.accentMuted }]}>
            <Text style={[styles.badgeText, { color: colors.accent }]}>{workspace.product.toUpperCase()}</Text>
          </View>
        </View>
        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{workplace.name}</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {workspace.category} · {roleLabel(workplace.role)}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Tools workplace={workplace} />
        </View>
        <TouchableOpacity
          onPress={() => void Linking.openURL(SUITE_URL)}
          style={[styles.webLink, { borderTopColor: colors.borderColor, paddingBottom: insets.bottom + 14 }]}
          accessibilityRole="link"
        >
          <ExternalLink size={15} color={colors.accent} />
          <Text style={[styles.webText, { color: colors.accent }]}>Open {workspace.product} on the web</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 },
  backText: { fontSize: 13, fontWeight: "700" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  titleBlock: { paddingHorizontal: 16, paddingTop: 16 },
  title: { fontSize: 20, fontWeight: "900" },
  subtitle: { fontSize: 12, marginTop: 4 },
  webLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderTopWidth: 1,
    paddingTop: 14,
  },
  webText: { fontSize: 14, fontWeight: "800" },
});
