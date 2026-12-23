import React from "react";
import { View, TouchableOpacity, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Home, Compass, Plus, Dumbbell, CreditCard, type AppIcon } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { brandGradient } from "../../theme/brand";
import { haptics } from "../../lib/haptics";
import { useTabReselect } from "../../store/tabReselectStore";
import { METAL_ACTIVE, PEARL_ACTIVE } from "../../theme/savedTheme";
import { LiquidMetal } from "../prism/LiquidMetal";

export type MobileTab = "sodia" | "discover" | "track" | "cards" | "profile";

interface BottomBarProps {
  currentTab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
  onPressCreate?: () => void;
}

const LEFT: [MobileTab, string, AppIcon][] = [
  ["sodia", "Feed", Home],
  ["discover", "Venues", Compass],
];
const RIGHT: [MobileTab, string, AppIcon][] = [
  ["track", "Track", Dumbbell],
  ["cards", "Wallet", CreditCard],
];

/**
 * How far the floating tab bar sits from the bottom edge. On a phone with a home indicator it
 * overlaps the indicator's safe area a little, as iOS's own floating tab bar does, and stays clear
 * of the indicator itself; elsewhere it keeps a small gap.
 */
export function dockOffset(safeBottom: number): number {
  return safeBottom > 0 ? Math.max(safeBottom - 14, 8) : 10;
}

/** The tab bar on a phone. The tab you're on is drawn filled and bold, as in Meta's apps. */
export function BottomBar({ currentTab, onSelectTab, onPressCreate }: BottomBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, themeMode } = useThemeStore();
  const isLight = themeMode === "light";

  const tab = ([id, label, Icon]: [MobileTab, string, AppIcon]) => {
    const active = currentTab === id;
    return (
      <TouchableOpacity
        key={id}
        onPress={() => {
          haptics.tap();
          // Tapping the open tab again takes its screen back to the top, as in Meta's apps.
          if (active) useTabReselect.getState().reselect(id);
          else onSelectTab(id);
        }}
        style={styles.tabButton}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
        hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
      >
        <Icon
          size={23}
          color={active ? colors.textPrimary : colors.textMuted}
          fill={active && id === "sodia" ? colors.textPrimary : "none"}
          strokeWidth={active ? 2.25 : 1.75}
        />
        <Text
          style={[
            styles.label,
            { color: active ? colors.textPrimary : colors.textMuted },
            active && styles.labelActive,
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.dockContainer, { bottom: dockOffset(insets.bottom) }]}>
      <View
        style={[
          styles.dockSurface,
          {
            backgroundColor: colors.bgDock,
            borderColor: colors.borderColor,
            shadowColor: isLight ? "#64748B" : "#000000",
            shadowOpacity: isLight ? 0.16 : 0.5,
          },
        ]}
      >
        {LEFT.map(tab)}
        <View style={styles.centerBtnContainer}>
          <TouchableOpacity
            onPress={onPressCreate}
            accessibilityRole="button"
            accessibilityLabel="Create post"
            activeOpacity={0.85}
            style={[styles.createBtn, !METAL_ACTIVE && brandGradient, { borderColor: colors.bgDock }]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            {METAL_ACTIVE ? <LiquidMetal style={[StyleSheet.absoluteFill, { borderRadius: 24 }]} tint={0.7} /> : null}
            <View style={styles.plusMark}>
              <Plus size={24} color={PEARL_ACTIVE ? "#1C1D24" : "#FFFFFF"} strokeWidth={2.5} />
            </View>
          </TouchableOpacity>
        </View>
        {RIGHT.map(tab)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockContainer: { position: "absolute", left: 18, right: 18, zIndex: 50 },
  dockSurface: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    borderRadius: 32,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 18,
    elevation: 16,
  },
  tabButton: { flex: 1, height: 64, alignItems: "center", justifyContent: "center" },
  centerBtnContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  createBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -16,
    shadowColor: PEARL_ACTIVE ? "#B9A8FF" : METAL_ACTIVE ? "#9D7CFF" : "#FB437F",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 3,
  },
  // Above the liquid metal.
  plusMark: { zIndex: 2 },
  label: { fontSize: 10, fontWeight: "500", marginTop: 3 },
  labelActive: { fontWeight: "700" },
});
