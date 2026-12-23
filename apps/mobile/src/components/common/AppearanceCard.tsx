import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Moon, Smartphone, Sparkles, Sun, type AppIcon } from "../../theme/icons";
import { satin } from "../../theme/brand";
import { haptics } from "../../lib/haptics";
import { useThemeStore, type ThemeFinish, type ThemePreference } from "../../theme/theme";

const MODES: { value: ThemePreference; label: string; Icon: AppIcon }[] = [
  { value: "system", label: "System", Icon: Smartphone },
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
];
const FINISHES: { value: ThemeFinish; label: string; Icon?: AppIcon }[] = [
  { value: "classic", label: "Classic" },
  { value: "liquid", label: "Liquid", Icon: Sparkles },
];

/** Settings → Appearance: Light, Dark or System; then Classic, or Liquid (Pearl in Light, Prism in Dark). */
export function AppearanceCard() {
  const { colors, preference, finish, setPreference, setFinish } = useThemeStore();
  const row = <T extends string>(
    label: string,
    options: { value: T; label: string; Icon?: AppIcon }[],
    current: T,
    choose: (value: T) => void,
  ) => (
    <>
      <Text style={[styles.rowLabel, { color: colors.textMuted }]}>{label}</Text>
      <View
        style={[styles.toggle, { backgroundColor: colors.bgInput }]}
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
      >
        {options.map(({ value, label: text, Icon }) => {
          const selected = current === value;
          return (
            <TouchableOpacity
              key={value}
              onPress={() => {
                haptics.tap();
                choose(value);
              }}
              style={[styles.option, selected && satin]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              {Icon ? <Icon size={14} color={selected ? "#FFFFFF" : colors.textMuted} /> : null}
              <Text
                style={[styles.optionText, { color: selected ? "#FFFFFF" : colors.textMuted }, selected && styles.on]}
              >
                {text}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <Text style={styles.header}>Appearance</Text>
      {row("Mode", MODES, preference, setPreference)}
      {row("Finish", FINISHES, finish, setFinish)}
      <Text style={[styles.note, { color: colors.textMuted }]}>
        Liquid: Pearl in Light, Prism in Dark, with liquid-metal accents. The app restarts to switch into, out of or
        between them.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, borderWidth: 1 },
  header: { color: "#71717A", fontSize: 10, fontWeight: "700", marginBottom: 4 },
  rowLabel: { fontSize: 12, fontWeight: "600", marginTop: 10, marginBottom: 6 },
  toggle: { flexDirection: "row", borderRadius: 10, padding: 3, gap: 4 },
  option: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
  },
  optionText: { fontSize: 12, fontWeight: "600" },
  on: { fontWeight: "700" },
  note: { fontSize: 12, lineHeight: 17, marginTop: 10 },
});
