import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Modal } from "./Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Moon, Sun, Smartphone, Sparkles, type AppIcon } from "../../theme/icons";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useThemeStore, type ThemePreference } from "../../theme/theme";
import { haptics } from "../../lib/haptics";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { SettingsMemberCard } from "./SettingsMemberCard";
import { SettingsHelpCard } from "./SettingsHelpCard";
import { SettingsBusinessCard } from "./SettingsBusinessCard";
import { SettingsAccountCard } from "./SettingsAccountCard";
import { EditProfileModal } from "../profile/EditProfileModal";
import type { Workplace } from "sodia-core";
import { satin } from "../../theme/brand";

const THEME_OPTIONS: { value: ThemePreference; label: string; Icon: AppIcon }[] = [
  { value: "system", label: "System", Icon: Smartphone },
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "prism", label: "Prism", Icon: Sparkles },
  { value: "pearl", label: "Pearl", Icon: Sparkles },
];

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenWorkplace?: (workplace: Workplace) => void;
  onOpenMyVenues?: () => void;
  onOpenMyCoaches?: () => void;
  onReportProblem?: () => void;
}

export function SettingsModal({
  visible,
  onClose,
  onOpenWorkplace,
  onOpenMyVenues,
  onOpenMyCoaches,
  onReportProblem,
}: SettingsModalProps) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const { profile, isGuest } = useEcosystemStore();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const { colors, preference, setPreference } = useThemeStore();

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View {...edgeBack} style={[styles.container, { backgroundColor: colors.bgScreen }]}>
        {/* TOP BAR */}
        <View
          style={[
            styles.topBar,
            {
              paddingTop: insets.top + 10,
              borderBottomColor: colors.borderColor,
              backgroundColor: colors.bgHeader,
            },
          ]}
        >
          <TouchableOpacity onPress={onClose} style={styles.backBtn}>
            <ArrowLeft size={20} color={colors.textPrimary} />
            <Text style={[styles.backBtnText, { color: colors.textPrimary }]}>Back</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Settings</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* THEME & APPEARANCE */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
            <Text style={[styles.cardHeader, { marginBottom: 12 }]}>Appearance</Text>
            <View
              style={[styles.themeToggleRow, { backgroundColor: colors.bgInput }]}
              accessibilityRole="radiogroup"
              accessibilityLabel="Appearance"
            >
              {THEME_OPTIONS.map(({ value, label, Icon }) => {
                const selected = preference === value;
                return (
                  <TouchableOpacity
                    key={value}
                    onPress={() => {
                      haptics.tap();
                      setPreference(value);
                    }}
                    style={[styles.themeOptionBtn, selected && satin]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                  >
                    <Icon size={14} color={selected ? "#FFFFFF" : colors.textMuted} />
                    <Text style={[styles.themeOptionText, selected && styles.themeOptionTextActive]}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={[styles.themeNote, { color: colors.textMuted }]}>
              Prism: dark, with silver lettering and liquid chrome. Pearl: light, with pearl glass. The app restarts to
              switch into or out of them.
            </Text>
          </View>

          {/* ATHLETE PROFILE */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
            <Text style={styles.cardHeader}>Profile</Text>
            <View style={[styles.row, { borderBottomColor: colors.borderLight }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Display Name</Text>
              <Text style={[styles.value, { color: colors.textPrimary }]}>
                {profile.name ?? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim()}
              </Text>
            </View>
            <View style={[styles.row, { borderBottomColor: colors.borderLight }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Handle</Text>
              <Text style={[styles.value, { color: colors.textPrimary }]}>@{profile.username}</Text>
            </View>
          </View>

          {/* USERNAME FOR THE FRONT DESK + MY VENUES */}
          <SettingsMemberCard
            onOpenMyVenues={() => {
              onClose();
              onOpenMyVenues?.();
            }}
            onOpenMyCoaches={() => {
              onClose();
              onOpenMyCoaches?.();
            }}
          />

          <SettingsHelpCard
            visible={visible}
            onReportProblem={() => {
              onClose();
              onReportProblem?.();
            }}
          />

          {/* ACCOUNT & AUTH */}
          <SettingsAccountCard onClose={onClose} onEditProfile={() => setIsEditOpen(true)} />

          <SettingsBusinessCard
            enabled={visible && !isGuest}
            onOpenWorkplace={(workplace) => {
              onClose();
              onOpenWorkplace?.(workplace);
            }}
          />
        </ScrollView>
      </View>
      <EditProfileModal visible={isEditOpen} onClose={() => setIsEditOpen(false)} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { flexDirection: "row", alignItems: "center", minWidth: 44, minHeight: 44 },
  backBtnText: { fontSize: 13, fontWeight: "600", marginLeft: 4 },
  headerTitle: { fontSize: 16, fontWeight: "700" },
  scrollContent: { padding: 16, paddingBottom: 60, gap: 14 },
  card: { borderRadius: 16, padding: 16, borderWidth: 1 },
  cardHeader: { color: "#71717A", fontSize: 10, fontWeight: "700" },
  themeToggleRow: {
    flexDirection: "row",
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 3,
    gap: 4,
    marginTop: 4,
  },
  themeNote: { fontSize: 12, lineHeight: 17, marginTop: 10 },
  themeOptionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
  },
  themeOptionText: { color: "#A1A1AA", fontSize: 12, fontWeight: "600" },
  themeOptionTextActive: { color: "#FFFFFF", fontWeight: "700" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  label: { fontSize: 13 },
  value: { fontSize: 13, fontWeight: "600" },
});
