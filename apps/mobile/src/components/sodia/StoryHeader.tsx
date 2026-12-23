import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MoreHorizontal, X } from "../../theme/icons";
import { Avatar } from "../common/Avatar";
import { formatTimeAgo } from "../../services/messagingService";
import type { StoryItem } from "../../lib/stories";

/** The top of a story, as on Instagram: their photo and name (tap to open them), how long ago, ⋯ and close. */
export function StoryHeader({
  story,
  isOwn,
  onOpenPerson,
  onMore,
  onClose,
}: {
  story: StoryItem;
  isOwn: boolean;
  onOpenPerson: () => void;
  onMore?: () => void;
  onClose: () => void;
}) {
  return (
    <View style={styles.bar}>
      <TouchableOpacity
        style={styles.who}
        onPress={isOwn ? undefined : onOpenPerson}
        disabled={isOwn}
        accessibilityRole="button"
        accessibilityLabel={isOwn ? "Your story" : `Open ${story.name}`}
      >
        <Avatar uri={story.avatar} name={story.name} size={32} />
        <Text style={styles.name} numberOfLines={1}>
          {isOwn ? "Your story" : story.name}
        </Text>
        <Text style={styles.time}>{formatTimeAgo(story.createdAt)}</Text>
      </TouchableOpacity>
      {onMore && (
        <TouchableOpacity
          onPress={onMore}
          style={styles.icon}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Story options"
        >
          <MoreHorizontal size={22} color="#FFFFFF" />
        </TouchableOpacity>
      )}
      <TouchableOpacity
        onPress={onClose}
        style={styles.icon}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel="Close story"
      >
        <X size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingTop: 10, gap: 4, zIndex: 20 },
  who: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  name: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    flexShrink: 1,
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowRadius: 3,
  },
  time: { color: "rgba(255,255,255,0.75)", fontSize: 13, textShadowColor: "rgba(0,0,0,0.4)", textShadowRadius: 3 },
  icon: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
});
