import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import type { AppIcon } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";

/** The icon tabs under a profile's header, edge to edge, as on Instagram: the chosen one underlined. */
export function ProfileTabBar<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: readonly { id: T; label: string; Icon: AppIcon }[];
  active: T;
  onChange: (id: T) => void;
}) {
  const { colors } = useThemeStore();
  return (
    <View style={[styles.bar, { borderBottomColor: colors.borderColor }]} accessibilityRole="tablist">
      {tabs.map(({ id, label, Icon }) => {
        const on = id === active;
        return (
          <TouchableOpacity
            key={id}
            onPress={() => onChange(id)}
            style={[styles.tab, on && { borderBottomColor: colors.textPrimary }]}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: on }}
          >
            <Icon size={18} color={on ? colors.textPrimary : colors.textMuted} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth, marginTop: 12 },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: "transparent",
  },
});
