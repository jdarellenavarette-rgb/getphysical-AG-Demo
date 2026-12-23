import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, TextInput } from "react-native";
import { Heart, MessageCircle } from "../../theme/icons";

/** Quick reactions shown while you write, as on Instagram; each is sent to them as a message. */
export const STORY_REACTIONS = ["😂", "😮", "😍", "😢", "👏", "🔥", "💪", "🎉"] as const;

/**
 * The bottom of someone else's story: a message to them, the comments, and a heart. While you type,
 * a row of quick reactions appears above.
 */
export function StoryReplyBar({
  name,
  bottomInset,
  sentNote,
  liked,
  commentCount,
  onSend,
  onReact,
  onToggleLike,
  onOpenComments,
  onTypingChange,
}: {
  name: string;
  bottomInset: number;
  sentNote: string | null;
  liked: boolean;
  commentCount: number;
  onSend: (text: string) => void;
  onReact: (emoji: string) => void;
  onToggleLike: () => void;
  onOpenComments: () => void;
  onTypingChange: (typing: boolean) => void;
}) {
  const [replyText, setReplyText] = useState("");
  const [focused, setFocused] = useState(false);
  const reply = () => {
    const text = replyText.trim();
    if (!text) return;
    onSend(text);
    setReplyText("");
  };
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottomInset, 12) + 6 }]}>
      {sentNote ? <Text style={styles.sentNote}>{sentNote}</Text> : null}
      {focused && (
        <View style={styles.reactions}>
          {STORY_REACTIONS.map((emoji) => (
            <TouchableOpacity
              key={emoji}
              onPress={() => onReact(emoji)}
              accessibilityRole="button"
              accessibilityLabel={`React with ${emoji}`}
            >
              <Text style={styles.reaction}>{emoji}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder={`Send message to ${name.split(" ")[0] ?? name}`}
          placeholderTextColor="rgba(255,255,255,0.75)"
          value={replyText}
          onChangeText={setReplyText}
          onFocus={() => {
            setFocused(true);
            onTypingChange(true);
          }}
          onBlur={() => {
            // Let a tap on a reaction land before the row goes.
            setTimeout(() => setFocused(false), 150);
            onTypingChange(false);
          }}
          onSubmitEditing={reply}
          returnKeyType="send"
          accessibilityLabel="Reply to story"
        />
        <TouchableOpacity
          onPress={onOpenComments}
          style={styles.icon}
          accessibilityRole="button"
          accessibilityLabel="Comments"
        >
          <MessageCircle size={26} color="#FFFFFF" />
          {commentCount > 0 ? <Text style={styles.count}>{commentCount}</Text> : null}
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onToggleLike}
          style={styles.icon}
          accessibilityRole="button"
          accessibilityLabel={liked ? "Unlike story" : "Like story"}
          accessibilityState={{ selected: liked }}
        >
          <Heart size={26} color="#FFFFFF" fill={liked ? "#FF3040" : undefined} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 12, zIndex: 30 },
  sentNote: { color: "#FFFFFF", fontSize: 12, fontWeight: "600", textAlign: "center", marginBottom: 8 },
  reactions: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 8, paddingBottom: 12 },
  reaction: { fontSize: 30 },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.6)",
    paddingHorizontal: 16,
    color: "#FFFFFF",
    fontSize: 16,
  },
  icon: { width: 42, height: 44, alignItems: "center", justifyContent: "center" },
  count: { position: "absolute", top: 2, right: 0, color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
});
