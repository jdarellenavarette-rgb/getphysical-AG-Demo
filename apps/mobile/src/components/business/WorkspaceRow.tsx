import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useThemeStore } from "../../theme/theme";

/** One line in a workspace list: a title, a detail line, and a short value on the right. */
export function WorkspaceRow({ title, detail, aside }: { title: string; detail: string; aside?: string }) {
  const { colors } = useThemeStore();
  return (
    <View style={[styles.row, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[styles.detail, { color: colors.textMuted }]}>{detail}</Text>
      </View>
      {aside ? <Text style={[styles.aside, { color: colors.textSecondary }]}>{aside}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  title: { fontSize: 14, fontWeight: "700" },
  detail: { fontSize: 12, marginTop: 3 },
  aside: { fontSize: 12, fontWeight: "700" },
});
