import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { Modal } from "./Modal";
import {
  X,
  RefreshCw,
  Settings as SettingsIcon,
  ChevronRight,
  LifeBuoy,
  LogIn,
  LogOut,
  Bookmark,
  type AppIcon,
} from "../../theme/icons";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useThemeStore } from "../../theme/theme";
import { signOut } from "../../services/authService";
import { Avatar } from "./Avatar";
import { SheetBackdrop } from "./SheetParts";
import { styles } from "./MenuDrawerModal.styles";
import { usePostScreens } from "../../store/postScreensStore";

interface MenuDrawerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectProfile?: () => void;
  onOpenSettings: () => void;
  onReportProblem: () => void;
}

/**
 * Opens from your photo in the top bar: your profile, settings, help, and signing out. The four
 * sections already sit in the tab bar, so they are not repeated here.
 */
export function MenuDrawerModal({
  visible,
  onClose,
  onSelectProfile,
  onOpenSettings,
  onReportProblem,
}: MenuDrawerModalProps) {
  const { profile, isGuest, setIsGuest, resetToEmpty } = useEcosystemStore();
  const { colors } = useThemeStore();
  const fullName = profile.name ?? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim();

  const item = (label: string, Icon: AppIcon, onPress: () => void, tone = colors.textPrimary) => (
    <TouchableOpacity
      key={label}
      onPress={() => {
        onClose();
        onPress();
      }}
      style={styles.row}
      accessibilityRole="button"
    >
      <Icon size={21} color={tone} />
      <Text style={[styles.rowText, { color: tone }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <SheetBackdrop onPress={onClose} />
        <View
          style={[styles.drawerContainer, { backgroundColor: colors.bgCard, borderRightColor: colors.borderColor }]}
        >
          <View style={styles.header}>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel="Close menu"
            >
              <X size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            <TouchableOpacity
              onPress={() => {
                onClose();
                onSelectProfile?.();
              }}
              activeOpacity={0.8}
              style={styles.userCard}
              accessibilityRole="button"
              accessibilityLabel="View your profile"
            >
              <Avatar uri={profile.avatar_url} name={fullName} size={52} />
              <View style={styles.userInfo}>
                <Text style={[styles.userName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {fullName || "Guest"}
                </Text>
                <Text style={[styles.userHandle, { color: colors.textMuted }]} numberOfLines={1}>
                  {profile.username ? `@${profile.username} · ` : ""}View your profile
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: colors.borderColor }]} />
            {!isGuest && item("Saved", Bookmark, usePostScreens.getState().openSaved)}
            {item("Settings", SettingsIcon, onOpenSettings)}
            {item("Help and report a problem", LifeBuoy, onReportProblem)}
            <View style={[styles.divider, { backgroundColor: colors.borderColor }]} />
            {isGuest
              ? item("Sign in or create an account", LogIn, () => setIsGuest(false))
              : item("Log out", LogOut, () => void signOut(), "#F87171")}

            {/* QA state tools: development builds only */}
            {__DEV__ && (
              <>
                <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>Developer tools</Text>
                <TouchableOpacity
                  onPress={() => {
                    resetToEmpty();
                    onClose();
                  }}
                  style={[styles.toolBtn, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
                >
                  <RefreshCw size={16} color={colors.accent} />
                  <View style={styles.toolTextWrap}>
                    <Text style={[styles.toolTitle, { color: colors.textPrimary }]}>Reset to empty state</Text>
                    <Text style={[styles.toolDesc, { color: colors.textMuted }]}>
                      Clear active passes, workouts and posts
                    </Text>
                  </View>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
