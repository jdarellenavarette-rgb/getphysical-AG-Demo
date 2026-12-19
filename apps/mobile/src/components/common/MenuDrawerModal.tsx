import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { Modal } from "./Modal";
import {
  X,
  Home,
  Compass,
  Dumbbell,
  CreditCard,
  RefreshCw,
  Settings as SettingsIcon,
  ChevronRight,
} from "lucide-react-native";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useThemeStore } from "../../theme/theme";
import { Avatar } from "./Avatar";
import { SheetBackdrop } from "./SheetParts";
import { styles } from "./MenuDrawerModal.styles";

interface MenuDrawerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectFeed?: () => void;
  onSelectDiscover?: () => void;
  onSelectTrack?: () => void;
  onSelectCards?: () => void;
  onSelectProfile?: () => void;
  onOpenSettings: () => void;
}

export function MenuDrawerModal({
  visible,
  onClose,
  onSelectFeed,
  onSelectDiscover,
  onSelectTrack,
  onSelectCards,
  onSelectProfile,
  onOpenSettings,
}: MenuDrawerModalProps) {
  const { profile, resetToEmpty } = useEcosystemStore();
  const { colors } = useThemeStore();

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <SheetBackdrop onPress={onClose} />
        <View
          style={[styles.drawerContainer, { backgroundColor: colors.bgCard, borderRightColor: colors.borderColor }]}
        >
          {/* TOP DRAWER HEADER */}
          <View style={[styles.header, { borderBottomColor: colors.borderColor }]}>
            <Text style={[styles.headerTitle, { color: colors.textMuted }]}>MENU</Text>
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
            {/* 1. TOP ATHLETE PROFILE CARD (ROUTED TO PROFILE HUB) */}
            <TouchableOpacity
              onPress={() => {
                onClose();
                onSelectProfile?.();
              }}
              activeOpacity={0.8}
              style={[styles.userCard, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
            >
              <Avatar uri={profile.avatar_url} name={profile.name} size={48} style={styles.avatar} />
              <View style={styles.userInfo}>
                <Text style={[styles.userName, { color: colors.textPrimary }]}>
                  {profile.name ?? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim()}
                </Text>
                <Text style={[styles.userHandle, { color: colors.textMuted }]}>@{profile.username} • View Profile</Text>
                {profile.active_role && profile.active_role !== "individual" ? (
                  <View style={styles.activeRoleBadge}>
                    <Text style={styles.activeRoleText}>{profile.active_role.toUpperCase()}</Text>
                  </View>
                ) : null}
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </TouchableOpacity>

            {/* 2. CORE APP NAVIGATION */}
            <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>GO TO</Text>

            <TouchableOpacity
              onPress={() => {
                onSelectFeed?.();
                onClose();
              }}
              style={[styles.navItem, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
            >
              <View style={[styles.navIconWrap, { backgroundColor: colors.bgInput }]}>
                <Home size={18} color={colors.textPrimary} />
              </View>
              <View style={styles.navTextWrap}>
                <Text style={[styles.navTitle, { color: colors.textPrimary }]}>Feed</Text>
                <Text style={[styles.navSubtitle, { color: colors.textMuted }]}>Posts and stories</Text>
              </View>
              <ChevronRight size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                onSelectDiscover?.();
                onClose();
              }}
              style={[styles.navItem, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
            >
              <View style={[styles.navIconWrap, { backgroundColor: colors.bgInput }]}>
                <Compass size={18} color={colors.textPrimary} />
              </View>
              <View style={styles.navTextWrap}>
                <Text style={[styles.navTitle, { color: colors.textPrimary }]}>Venues</Text>
                <Text style={[styles.navSubtitle, { color: colors.textMuted }]}>Gyms, courts & coaches near you</Text>
              </View>
              <ChevronRight size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                onSelectTrack?.();
                onClose();
              }}
              style={[styles.navItem, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
            >
              <View style={[styles.navIconWrap, { backgroundColor: colors.bgInput }]}>
                <Dumbbell size={18} color={colors.textPrimary} />
              </View>
              <View style={styles.navTextWrap}>
                <Text style={[styles.navTitle, { color: colors.textPrimary }]}>Track</Text>
                <Text style={[styles.navSubtitle, { color: colors.textMuted }]}>Workouts, runs, food and history</Text>
              </View>
              <ChevronRight size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                onSelectCards?.();
                onClose();
              }}
              style={[styles.navItem, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
            >
              <View style={[styles.navIconWrap, { backgroundColor: colors.bgInput }]}>
                <CreditCard size={18} color={colors.textPrimary} />
              </View>
              <View style={styles.navTextWrap}>
                <Text style={[styles.navTitle, { color: colors.textPrimary }]}>Wallet</Text>
                <Text style={[styles.navSubtitle, { color: colors.textMuted }]}>Entry QR, passes & receipts</Text>
              </View>
              <ChevronRight size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                onClose();
                onOpenSettings();
              }}
              style={[styles.navItem, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
            >
              <View style={[styles.navIconWrap, { backgroundColor: colors.bgInput }]}>
                <SettingsIcon size={18} color={colors.textPrimary} />
              </View>
              <View style={styles.navTextWrap}>
                <Text style={[styles.navTitle, { color: colors.textPrimary }]}>Settings</Text>
                <Text style={[styles.navSubtitle, { color: colors.textMuted }]}>Appearance and account</Text>
              </View>
              <ChevronRight size={16} color={colors.textMuted} />
            </TouchableOpacity>

            {/* 3. QA state tools: development builds only */}
            {__DEV__ && (
              <>
                <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>DEVELOPER TOOLS</Text>

                <TouchableOpacity
                  onPress={() => {
                    resetToEmpty();
                    onClose();
                  }}
                  style={[styles.toolBtn, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
                >
                  <RefreshCw size={16} color="#E11D48" />
                  <View style={styles.toolTextWrap}>
                    <Text style={[styles.toolTitle, { color: colors.textPrimary }]}>Reset to Empty State</Text>
                    <Text style={[styles.toolDesc, { color: colors.textMuted }]}>
                      Clear active passes, workouts & posts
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
