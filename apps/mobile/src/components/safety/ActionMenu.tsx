import React from "react";
import { View, Text, TouchableOpacity, Pressable, StyleSheet } from "react-native";
import { Modal } from "../common/Modal";
import type { LucideIcon } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";

export interface MenuAction {
  label: string;
  Icon: LucideIcon;
  danger?: boolean;
  onPress: () => void;
}

/** A short list of actions that slides up from the bottom: report, block, and the like. */
export function ActionMenu({ actions, onClose }: { actions: readonly MenuAction[] | null; onClose: () => void }) {
  const { colors } = useThemeStore();
  if (!actions) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <View style={[styles.sheet, { backgroundColor: colors.bgCard }]}>
          {actions.map(({ label, Icon, danger, onPress }) => (
            <TouchableOpacity
              key={label}
              onPress={() => {
                onClose();
                onPress();
              }}
              style={styles.option}
              accessibilityRole="button"
            >
              <Icon size={20} color={danger ? "#D0007A" : colors.textPrimary} />
              <Text style={[styles.optionText, { color: danger ? "#D0007A" : colors.textPrimary }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingVertical: 12, paddingBottom: 32 },
  option: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 24, paddingVertical: 14 },
  optionText: { fontSize: 15, fontWeight: "600" },
});
