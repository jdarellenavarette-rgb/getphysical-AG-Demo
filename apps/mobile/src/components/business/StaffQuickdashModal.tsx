import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, QrCode, Shield } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { QrScannerModal } from "../cards/QrScannerModal";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";

interface StaffQuickdashModalProps {
  visible: boolean;
  onClose: () => void;
}

/** Front-desk check-in for staff: opens the scanner, which reports each scan's result itself. */
export function StaffQuickdashModal({ visible, onClose }: StaffQuickdashModalProps) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const { colors } = useThemeStore();
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <QrScannerModal visible={isScannerOpen} onClose={() => setIsScannerOpen(false)} title="Member check-in" />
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
            <Text style={[styles.backBtnText, { color: colors.textPrimary }]}>Settings</Text>
          </TouchableOpacity>
          <View style={styles.badge}>
            <Shield size={12} color="#10B981" />
            <Text style={styles.badgeText}>STAFF CHECK-IN</Text>
          </View>
        </View>

        <View style={styles.content}>
          <View style={[styles.venueCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
            <Text style={[styles.venueTitle, { color: colors.textPrimary }]}>Front desk check-in</Text>
            <Text style={[styles.venueSub, { color: colors.textMuted }]}>
              Scan a member's card to check them in. The result shows right after each scan.
            </Text>
            <TouchableOpacity onPress={() => setIsScannerOpen(true)} accessibilityRole="button" style={styles.scanBtn}>
              <QrCode size={16} color="#FFFFFF" />
              <Text style={styles.scanBtnText}>Scan member card</Text>
            </TouchableOpacity>
          </View>
        </View>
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
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: { color: "#10B981", fontSize: 10, fontWeight: "800" },
  content: { padding: 16 },
  venueCard: { borderRadius: 12, padding: 14, borderWidth: 1 },
  venueTitle: { fontSize: 14, fontWeight: "800" },
  venueSub: { fontSize: 11, marginTop: 4, lineHeight: 16 },
  scanBtn: {
    marginTop: 12,
    backgroundColor: "#10B981",
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  scanBtnText: { color: "#FFFFFF", fontWeight: "800" },
});
