import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Eye, MessageCircle } from "../../theme/icons";

/** The bottom of your own story: how many people saw it (tap for the list) and its comments. */
export function StoryOwnBar({
  viewCount,
  commentCount,
  bottomInset,
  onOpenViewers,
  onOpenComments,
}: {
  viewCount: number | null;
  commentCount: number;
  bottomInset: number;
  onOpenViewers: () => void;
  onOpenComments: () => void;
}) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottomInset, 12) + 6 }]}>
      <TouchableOpacity
        onPress={onOpenViewers}
        style={styles.seen}
        accessibilityRole="button"
        accessibilityLabel="Seen by"
      >
        <Eye size={22} color="#FFFFFF" />
        <Text style={styles.text}>{viewCount === null ? "Seen by" : `Seen by ${viewCount}`}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onOpenComments}
        style={styles.seen}
        accessibilityRole="button"
        accessibilityLabel="Comments"
      >
        <MessageCircle size={22} color="#FFFFFF" />
        <Text style={styles.text}>{commentCount}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    zIndex: 30,
  },
  seen: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  text: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
});
