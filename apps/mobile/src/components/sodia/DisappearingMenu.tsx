import React, { useState } from "react";
import { View, Text, TouchableOpacity, Pressable, StyleSheet } from "react-native";
import { Modal } from "../common/Modal";
import { Check, Timer } from "lucide-react-native";
import { DISAPPEAR_OPTIONS } from "sodia-core";
import { useThemeStore } from "../../theme/theme";

interface DisappearingMenuProps {
  seconds: number | null;
  onChange: (seconds: number | null) => Promise<string | null>;
}

/** The timer button in a chat's header: new messages disappear for both people after 24 hours or 7 days. */
export function DisappearingMenu({ seconds, onChange }: DisappearingMenuProps) {
  const { colors } = useThemeStore();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const on = seconds !== null;

  const choose = async (next: number | null) => {
    if (next === seconds) return setOpen(false);
    const message = await onChange(next);
    setError(message);
    if (!message) setOpen(false);
  };

  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel={on ? "Disappearing messages are on" : "Disappearing messages"}
      >
        <Timer size={20} color={on ? colors.accent : colors.textMuted} />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={[styles.sheet, { backgroundColor: colors.bgCard }]}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Disappearing messages</Text>
            <Text style={[styles.body, { color: colors.textMuted }]}>
              New messages, photos and files in this chat disappear for both of you after the time you choose.
            </Text>
            {DISAPPEAR_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.label}
                onPress={() => void choose(option.seconds)}
                style={styles.option}
                accessibilityRole="radio"
                accessibilityState={{ selected: option.seconds === seconds }}
              >
                <Text style={[styles.optionText, { color: colors.textPrimary }]}>{option.label}</Text>
                {option.seconds === seconds && <Check size={18} color={colors.accent} />}
              </TouchableOpacity>
            ))}
            {error && <Text style={styles.error}>{error}</Text>}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { marginLeft: "auto", width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 20, paddingBottom: 32 },
  title: { fontSize: 16, fontWeight: "700" },
  body: { fontSize: 13, lineHeight: 19, marginTop: 6, marginBottom: 10 },
  option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14 },
  optionText: { fontSize: 15, fontWeight: "600" },
  error: { color: "#D0007A", fontSize: 12, marginTop: 6 },
});
