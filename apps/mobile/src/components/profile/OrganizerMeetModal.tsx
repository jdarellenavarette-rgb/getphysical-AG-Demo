import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Trophy, ArrowLeft, Sparkles } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { EmptyState } from "../common/EmptyState";

interface OrganizerMeetModalProps {
  visible: boolean;
  onClose: () => void;
}

/** The organizer's workspace in the app. Events are not read from the backend yet, so it shows none. */
export function OrganizerMeetModal({ visible, onClose }: OrganizerMeetModalProps) {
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
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={styles.backBtn}
          >
            <ArrowLeft size={20} color={colors.textPrimary} />
            <Text style={[styles.backText, { color: colors.textPrimary }]}>Profile</Text>
          </TouchableOpacity>
          <View style={styles.rolePill}>
            <Sparkles size={12} color="#10B981" />
            <Text style={styles.rolePillText}>ORGANIZER PRO</Text>
          </View>
        </View>

        <EmptyState
          icon={Trophy}
          title="No events here yet"
          body="Events aren't shown in the app yet. Create and run your events in Organizer Pro on the web."
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  backText: { fontSize: 14, fontWeight: "700" },
  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(16,185,129,0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rolePillText: { color: "#10B981", fontSize: 10, fontWeight: "800" },
});
