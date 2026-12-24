import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Check, ChevronRight, Copy, MapPin, Share2, UserRound } from "../../theme/icons";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useMemberStore } from "../../store/memberStore";
import { useThemeStore } from "../../theme/theme";
import { canCopyDirectly, copyText } from "../../lib/clipboard";
import { haptics } from "../../lib/haptics";
import { SATIN_INK, satin } from "../../theme/brand";

interface SettingsMemberCardProps {
  onOpenMyVenues: () => void;
  onOpenMyCoaches: () => void;
}

/**
 * The member's side of venue membership in Settings: the username the front
 * desk or a coach needs to add them, and the ways in to "My venues" and
 * "My coaches" (flagged when an invitation is waiting for an answer).
 */
export function SettingsMemberCard({ onOpenMyVenues, onOpenMyCoaches }: SettingsMemberCardProps) {
  const invitations = useMemberStore((state) => state.coaches.filter((c) => c.status === "PENDING").length);
  const toCheck = useMemberStore((state) => state.suggestions.length);
  const { profile, isGuest } = useEcosystemStore();
  const { colors } = useThemeStore();
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  const username = profile.username;
  const CopyIcon = copied ? Check : canCopyDirectly ? Copy : Share2;

  const handleCopy = async () => {
    if (!username) return;
    haptics.tap();
    if ((await copyText(username)) !== "copied") return;
    setCopied(true);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <Text style={[styles.cardHeader, { color: colors.textMuted }]}>Membership</Text>

      {isGuest ? (
        <Text style={[styles.hint, { color: colors.textMuted }]}>
          Sign in to get a username venues can add you by, and to see the venues you belong to.
        </Text>
      ) : (
        <>
          <View style={styles.usernameRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Your username</Text>
              <Text selectable style={[styles.username, { color: colors.textPrimary }]}>
                {username ? `@${username}` : "Not set yet"}
              </Text>
            </View>
            {username ? (
              <TouchableOpacity
                onPress={() => void handleCopy()}
                style={[styles.copyBtn, { borderColor: colors.borderColor }]}
                accessibilityRole="button"
                accessibilityLabel={canCopyDirectly ? "Copy username" : "Copy or share username"}
              >
                <CopyIcon size={14} color={copied ? colors.textMuted : colors.accent} />
                <Text style={[styles.copyText, { color: copied ? colors.textMuted : colors.accent }]}>
                  {copied ? "Copied" : canCopyDirectly ? "Copy" : "Copy or share"}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            Give this to the front desk to be added as a member, or to a coach to be invited.
          </Text>
        </>
      )}

      <TouchableOpacity
        onPress={onOpenMyVenues}
        style={[styles.linkRow, { borderTopColor: colors.borderLight }]}
        accessibilityRole="button"
      >
        <View style={styles.linkLeft}>
          <MapPin size={18} color={colors.textPrimary} strokeWidth={1.75} />
          <Text style={[styles.linkTitle, { color: colors.textPrimary }]}>My venues</Text>
        </View>
        <View style={styles.linkLeft}>
          {toCheck > 0 ? (
            <View style={[styles.badge, satin]}>
              <Text style={styles.badgeText}>{toCheck} to check</Text>
            </View>
          ) : null}
          <ChevronRight size={14} color={colors.textMuted} />
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onOpenMyCoaches}
        style={[styles.linkRow, styles.linkRowNext, { borderTopColor: colors.borderLight }]}
        accessibilityRole="button"
        accessibilityLabel={
          invitations > 0
            ? `My coaches, ${invitations} invitation${invitations === 1 ? "" : "s"} waiting`
            : "My coaches"
        }
      >
        <View style={styles.linkLeft}>
          <UserRound size={18} color={colors.textPrimary} strokeWidth={1.75} />
          <Text style={[styles.linkTitle, { color: colors.textPrimary }]}>My coaches</Text>
        </View>
        <View style={styles.linkLeft}>
          {invitations > 0 ? (
            <View style={[styles.badge, satin]}>
              <Text style={styles.badgeText}>
                {invitations} invitation{invitations === 1 ? "" : "s"}
              </Text>
            </View>
          ) : null}
          <ChevronRight size={14} color={colors.textMuted} />
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, borderWidth: 1 },
  cardHeader: { fontSize: 10, fontWeight: "700", marginBottom: 10 },
  usernameRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  label: { fontSize: 12 },
  username: { fontSize: 17, fontWeight: "700", marginTop: 2 },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
  },
  copyText: { fontSize: 13, fontWeight: "700" },
  hint: { fontSize: 12, lineHeight: 17, marginTop: 8 },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
    marginTop: 12,
    paddingTop: 4,
    borderTopWidth: 1,
  },
  linkRowNext: { marginTop: 0 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { color: SATIN_INK, fontSize: 11, fontWeight: "700" },
  linkLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  linkTitle: { fontSize: 14, fontWeight: "600" },
});
