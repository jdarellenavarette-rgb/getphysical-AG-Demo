import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Users, Sparkles } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { EmptyState } from "../common/EmptyState";

interface CoachQuickdashModalProps {
  visible: boolean;
  onClose: () => void;
}

/** The coach's workspace in the app. Client check-ins are not read from the backend yet, so it shows none. */
export function CoachQuickdashModal({ visible, onClose }: CoachQuickdashModalProps) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const { colors } = useThemeStore();

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View {...edgeBack} style={[styles.container, { backgroundColor: colors.bgScreen }]}>
        <View
          style={[
            styles.topBar,
            {
              paddingTop: insets.top + 10,
              backgroundColor: colors.bgHeader,
              borderBottomColor: colors.borderColor,
            },
          ]}
        >
          <TouchableOpacity onPress={onClose} style={styles.backBtn}>
            <ArrowLeft size={20} color={colors.textPrimary} />
            <Text style={[styles.backBtnText, { color: colors.textPrimary }]}>Back</Text>
          </TouchableOpacity>
          <View style={styles.badge}>
            <Sparkles size={12} color="#3B82F6" />
            <Text style={styles.badgeText}>COACHDASH</Text>
          </View>
        </View>

        <EmptyState
          icon={Users}
          title="No clients here yet"
          body="Client check-ins aren't shown in the app yet. Manage your clients in CoachDash on the web."
        />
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
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingVertical: 4 },
  backBtnText: { fontSize: 13, fontWeight: "700" },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(59, 130, 246, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: { color: "#3B82F6", fontSize: 10, fontWeight: "800" },
});
