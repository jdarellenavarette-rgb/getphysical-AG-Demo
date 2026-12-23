import React, { useEffect, useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { useThemeStore } from "../../theme/theme";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { loadMyActivityStatus, saveMyActivityStatus } from "../../services/presenceService";
import { showAlert } from "../../lib/alerts";

/** "Show activity status": as on Instagram, turning it off also hides everyone else's from you. */
export function ActivityStatusRow({ visible }: { visible: boolean }) {
  const { colors } = useThemeStore();
  const isGuest = useEcosystemStore((state) => state.isGuest);
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (visible && !isGuest) void loadMyActivityStatus().then(setOn);
  }, [visible, isGuest]);
  if (isGuest) return null;
  const change = (next: boolean) => {
    setOn(next);
    void saveMyActivityStatus(next).then((saved) => {
      if (saved) return;
      setOn(!next);
      showAlert("Not saved", "Check your connection and try again.");
    });
  };
  return (
    <View style={[styles.row, { borderBottomColor: colors.borderLight }]}>
      <View style={styles.meta}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>Show activity status</Text>
        <Text style={[styles.hint, { color: colors.textMuted }]}>
          People you message can see when you were last active. Turn it off and you won't see theirs.
        </Text>
      </View>
      <Switch value={on} onValueChange={change} accessibilityLabel="Show activity status" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  meta: { flex: 1 },
  label: { fontSize: 14, fontWeight: "600" },
  hint: { fontSize: 12, marginTop: 2, lineHeight: 16 },
});
