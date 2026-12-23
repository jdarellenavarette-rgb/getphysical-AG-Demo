import React from "react";
import { View, Image, TouchableOpacity, StyleSheet } from "react-native";
import { MessageCircle, Bell, Search } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { useCrmMessagingStore } from "../../store/crmMessagingStore";
import { brandGradient, satin } from "../../theme/brand";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { Avatar } from "./Avatar";

interface HeaderBarProps {
  /** Your photo opens the menu: profile, settings, help and signing out. */
  onOpenMenu?: () => void;
  onOpenActivity?: () => void;
  onOpenInbox?: () => void;
  onOpenSearch?: () => void;
  onPressLogo?: () => void;
  /** Shows the dot on the bell until the activity screen has been opened. */
  hasUnseenActivity?: boolean;
}

export function HeaderBar({
  onOpenMenu,
  onOpenActivity,
  onOpenInbox,
  onOpenSearch,
  onPressLogo,
  hasUnseenActivity = false,
}: HeaderBarProps) {
  const { colors } = useThemeStore();
  const profile = useEcosystemStore((state) => state.profile);
  const { threads } = useCrmMessagingStore();
  const unreadCount = threads.reduce((acc, t) => acc + (t.unreadCount || 0), 0);

  return (
    <View style={[styles.header, { backgroundColor: colors.bgHeader, borderBottomColor: colors.borderColor }]}>
      {/* YOUR PHOTO (OPENS THE MENU) AND THE BRAND */}
      <View style={styles.leftGroup}>
        <TouchableOpacity
          onPress={onOpenMenu}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={[styles.avatarRing, brandGradient]}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
        >
          <Avatar
            uri={profile.avatar_url}
            name={profile.name}
            size={28}
            style={[styles.avatar, { borderColor: colors.bgHeader }]}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onPressLogo}
          style={styles.logoTouch}
          accessibilityRole="button"
          accessibilityLabel="GetPhysical, go to feed"
        >
          {/* One white-on-clear file, tinted to suit the light or dark header. */}
          <Image
            source={require("../../../assets/brand/gp_wordmark.png")}
            style={[styles.wordmark, { tintColor: colors.textPrimary }]}
            resizeMode="contain"
          />
        </TouchableOpacity>
      </View>

      {/* QUICK ACTIONS: SEARCH, MESSAGES, ACTIVITY */}
      <View style={styles.rightGroup}>
        <TouchableOpacity
          onPress={onOpenSearch}
          hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
          style={styles.iconCircle}
          accessibilityRole="button"
          accessibilityLabel="Search"
        >
          <Search size={23} color={colors.textPrimary} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onOpenInbox}
          hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
          style={styles.iconCircle}
          accessibilityRole="button"
          accessibilityLabel="Messages"
        >
          <MessageCircle size={23} color={colors.textPrimary} strokeWidth={1.75} />
          {unreadCount > 0 && <View style={[styles.notificationDot, { borderColor: colors.bgHeader }]} />}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onOpenActivity}
          hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
          style={styles.iconCircle}
          accessibilityRole="button"
          accessibilityLabel="Activity"
        >
          <Bell size={23} color={colors.textPrimary} strokeWidth={1.75} />
          {hasUnseenActivity && <View style={[styles.notificationDot, { borderColor: colors.bgHeader }]} />}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    zIndex: 40,
  },
  leftGroup: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatarRing: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  avatar: { borderWidth: 2 },
  logoTouch: { paddingVertical: 9 },
  wordmark: { width: 135, height: 22 },
  rightGroup: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  notificationDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    ...satin,
    borderWidth: 1.5,
  },
});
