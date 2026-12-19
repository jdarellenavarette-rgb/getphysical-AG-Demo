import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { displayFont } from "../../theme/fonts";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  body: string;
  /** Optional single action that fills the screen. */
  actionLabel?: string;
  onAction?: () => void;
  /** Tighter spacing when shown inside a card rather than a whole screen. */
  compact?: boolean;
}

/** The one empty state used across the app: icon, one line of explanation, at most one action. */
export function EmptyState({ icon: Icon, title, body, actionLabel, onAction, compact = false }: EmptyStateProps) {
  const { colors } = useThemeStore();
  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <View style={[styles.iconCircle, { borderColor: colors.textPrimary }]}>
        <Icon size={30} color={colors.textPrimary} strokeWidth={1.5} />
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>{body}</Text>
      {actionLabel && onAction ? (
        <TouchableOpacity
          onPress={onAction}
          style={[styles.action, { backgroundColor: colors.accentSolid }]}
          accessibilityRole="button"
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingHorizontal: 32, paddingVertical: 56 },
  wrapCompact: { paddingVertical: 28 },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { ...displayFont, fontSize: 18, fontWeight: "700", marginTop: 16, textAlign: "center" },
  body: { fontSize: 14, lineHeight: 20, marginTop: 6, textAlign: "center" },
  action: {
    marginTop: 20,
    minHeight: 48,
    paddingHorizontal: 28,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
});
