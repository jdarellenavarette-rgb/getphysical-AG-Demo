import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image, StyleSheet } from "react-native";
import { activityText, groupNames, type ActivityGroup, type ActivityRow } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { Avatar } from "../common/Avatar";
import { formatTimeAgo } from "../../services/messagingService";
import { SATIN_INK, satin } from "../../theme/brand";

interface ActivityItemProps {
  /** One entry: likes of one post and new followers come grouped. */
  group: ActivityGroup;
  onOpen: (row: ActivityRow) => void;
  onOpenPerson: (row: ActivityRow) => void;
  /** Answers a follow or friend request; resolves to an error message, or null when done. */
  onAnswer: (row: ActivityRow, accept: boolean) => Promise<string | null>;
}

/** One entry: who, what, when, and the post it was about; a follow request can be answered here. */
export function ActivityItem({ group, onOpen, onOpenPerson, onAnswer }: ActivityItemProps) {
  const { row } = group;
  const names = groupNames(group);
  const { colors } = useThemeStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const answer = async (accept: boolean) => {
    setBusy(true);
    setError(null);
    const message = await onAnswer(row, accept);
    setBusy(false);
    if (message) setError(message);
  };

  return (
    <TouchableOpacity
      onPress={() => onOpen(row)}
      style={[styles.row, group.unread && { backgroundColor: colors.accentMuted }]}
      accessibilityRole="button"
      accessibilityLabel={`${names} ${activityText(row)}`}
    >
      <TouchableOpacity
        onPress={() => onOpenPerson(row)}
        accessibilityRole="button"
        accessibilityLabel={row.actor_name}
      >
        <Avatar uri={row.actor_avatar} name={row.actor_name} size={40} />
      </TouchableOpacity>
      <View style={styles.body}>
        <Text style={[styles.text, { color: colors.textPrimary }]} numberOfLines={3}>
          <Text style={styles.name}>{names} </Text>
          {activityText(row)}
          <Text style={{ color: colors.textMuted }}> {formatTimeAgo(row.created_at)}</Text>
        </Text>
        {row.request_open && (
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={() => void answer(true)}
              disabled={busy}
              style={[styles.button, satin, busy && styles.disabled]}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>{row.kind === "FRIEND_REQUEST" ? "Confirm" : "Accept"}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void answer(false)}
              disabled={busy}
              style={[styles.button, { backgroundColor: colors.bgCardSecondary }, busy && styles.disabled]}
              accessibilityRole="button"
            >
              <Text style={[styles.buttonText, { color: colors.textPrimary }]}>
                {row.kind === "FRIEND_REQUEST" ? "Delete" : "Decline"}
              </Text>
            </TouchableOpacity>
          </View>
        )}
        {error && <Text style={styles.error}>{error}</Text>}
      </View>
      {row.post_media ? <Image source={{ uri: row.post_media }} style={styles.thumb} /> : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  body: { flex: 1, gap: 8 },
  text: { fontSize: 13, lineHeight: 18 },
  name: { fontWeight: "700" },
  actions: { flexDirection: "row", gap: 8 },
  button: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 8 },
  buttonText: { color: SATIN_INK, fontSize: 12, fontWeight: "700" },
  disabled: { opacity: 0.5 },
  error: { color: "#F87171", fontSize: 12 },
  thumb: { width: 44, height: 44, borderRadius: 6 },
});
