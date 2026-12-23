import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Moon, Smartphone, Sparkles, Sun, type AppIcon } from "../../theme/icons";
import { satin } from "../../theme/brand";
import { haptics } from "../../lib/haptics";
import { METAL_ACTIVE, PEARL_ACTIVE } from "../../theme/savedTheme";
import { LiquidMetal } from "../prism/LiquidMetal";

/** The chosen option's words: dark on Pearl's glass, white elsewhere. */
const INK = PEARL_ACTIVE ? "#1C1D24" : "#FFFFFF";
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
              style={[styles.option, selected && !METAL_ACTIVE && satin]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              {/* With Liquid on, the chosen option is the same liquid metal as the rest of Prism or Pearl. */}
              {selected && METAL_ACTIVE ? <LiquidMetal style={styles.liquid} tint={0.9} /> : null}
              {Icon ? (
                <View style={styles.above}>
                  <Icon size={14} color={selected ? INK : colors.textMuted} />
                </View>
              ) : null}
              <Text
                style={[
                  styles.optionText,
                  { color: selected ? INK : colors.textMuted },
                  selected && styles.on,
                  selected && METAL_ACTIVE && !PEARL_ACTIVE && styles.lift,
                ]}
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
  optionText: { fontSize: 12, fontWeight: "600", zIndex: 1 },
  on: { fontWeight: "700" },
  liquid: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 8 },
  above: { zIndex: 1 },
  lift: { textShadowColor: "rgba(0,0,0,0.45)", textShadowRadius: 4 },
  note: { fontSize: 12, lineHeight: 17, marginTop: 10 },
});
