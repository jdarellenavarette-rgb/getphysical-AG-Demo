import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Flag, Heart, Trash2 } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { Avatar } from "../common/Avatar";
import { formatTimeAgo } from "../../services/messagingService";
import type { FeedComment } from "../../store/commentsStore";
import { MentionText } from "./MentionText";

interface CommentRowProps {
  comment: FeedComment;
  /** A reply sits indented under its comment. */
  isReply: boolean;
  canDelete: boolean;
  canReport: boolean;
  onOpenAuthor: () => void;
  onReply: () => void;
  onLike: () => void;
  onReport: () => void;
  onDelete: () => void;
  /** Closes the sheet before a mentioned person's profile opens. */
  onLeave: () => void;
}

/** One comment, as on Instagram: who, when, the words, Reply, and a heart with its count. */
export function CommentRow(props: CommentRowProps) {
  const { comment: c, isReply } = props;
  const { colors } = useThemeStore();
  const pending = c.id.startsWith("local_");
  return (
    <View style={[styles.row, isReply && styles.reply]}>
      <TouchableOpacity
        onPress={props.onOpenAuthor}
        accessibilityRole="button"
        accessibilityLabel={`Open ${c.author}'s profile`}
      >
        <Avatar uri={c.avatar} name={c.author} size={isReply ? 26 : 34} />
      </TouchableOpacity>
      <View style={styles.body}>
        <View style={styles.authorRow}>
          <Text onPress={props.onOpenAuthor} style={[styles.author, { color: colors.textPrimary }]}>
            {c.author}
          </Text>
          <Text style={[styles.time, { color: colors.textMuted }]}>{formatTimeAgo(c.createdAt)}</Text>
        </View>
        <MentionText text={c.text} style={[styles.text, { color: colors.textSecondary }]} onOpen={props.onLeave} />
        <View style={styles.links}>
          {c.likes > 0 && (
            <Text style={[styles.link, { color: colors.textMuted }]}>
              {c.likes} {c.likes === 1 ? "like" : "likes"}
            </Text>
          )}
          {!pending && (
            <TouchableOpacity
              onPress={props.onReply}
              accessibilityRole="button"
              accessibilityLabel={`Reply to ${c.author}`}
            >
              <Text style={[styles.link, { color: colors.textMuted }]}>Reply</Text>
            </TouchableOpacity>
          )}
          {props.canReport && !pending && (
            <TouchableOpacity
              onPress={props.onReport}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={`Report or block, comment by ${c.author}`}
            >
              <Flag size={12} color={colors.textMuted} />
            </TouchableOpacity>
          )}
          {props.canDelete && !pending && (
            <TouchableOpacity
              onPress={props.onDelete}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Delete comment"
            >
              <Trash2 size={13} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>
      {!pending && (
        <TouchableOpacity
          onPress={props.onLike}
          style={styles.heart}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel={c.likedByMe ? "Unlike comment" : "Like comment"}
          accessibilityState={{ selected: c.likedByMe }}
        >
          <Heart
            size={14}
            color={c.likedByMe ? colors.accent : colors.textMuted}
            fill={c.likedByMe ? colors.accent : "none"}
          />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", marginBottom: 16, gap: 12 },
  reply: { marginLeft: 46, marginTop: -6 },
  body: { flex: 1 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  author: { fontSize: 13, fontWeight: "600" },
  time: { fontSize: 11 },
  text: { fontSize: 13, marginTop: 3, lineHeight: 18 },
  links: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 5 },
  link: { fontSize: 11, fontWeight: "600" },
  heart: { paddingHorizontal: 4, paddingTop: 6 },
});
