import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, TextInput } from "react-native";

/** Reply to someone's story, or react with an emoji: each is a direct message to them. */
export function StoryReplyBar({
  name,
  bottomInset,
  sentNote,
  onSend,
  onTypingChange,
}: {
  name: string;
  bottomInset: number;
  sentNote: string | null;
  onSend: (text: string) => void;
  onTypingChange: (typing: boolean) => void;
}) {
  const [replyText, setReplyText] = useState("");
  const reply = () => {
    const text = replyText.trim();
    if (!text) return;
    onSend(`Replied to your story: ${text}`);
    setReplyText("");
  };
  return (
    <View style={[styles.bottomReplyBar, { paddingBottom: Math.max(bottomInset, 16) + 8 }]}>
      {sentNote ? <Text style={styles.sentNote}>{sentNote}</Text> : null}
      <View style={styles.replyInputWrap}>
        <TextInput
          style={styles.replyInput}
          placeholder={`Reply to ${name}...`}
          placeholderTextColor="#A1A1AA"
          value={replyText}
          onChangeText={setReplyText}
          onFocus={() => onTypingChange(true)}
          onBlur={() => onTypingChange(false)}
          onSubmitEditing={reply}
          returnKeyType="send"
          accessibilityLabel="Reply to story"
        />
      </View>
      <View style={styles.quickEmojisRow}>
        {["🔥", "💪", "👏", "❤️"].map((emo) => (
          <TouchableOpacity
            key={emo}
            onPress={() => onSend(emo)}
            style={styles.emojiBtn}
            accessibilityRole="button"
            accessibilityLabel={`React with ${emo}`}
          >
            <Text style={styles.emojiText}>{emo}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sentNote: { color: "#10B981", fontSize: 12, fontWeight: "700", textAlign: "center", marginBottom: 8 },
  bottomReplyBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 10,
    zIndex: 25,
  },
  replyInputWrap: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  replyInput: { color: "#FAFAFA", fontSize: 13 },
  quickEmojisRow: { flexDirection: "row", gap: 8 },
  emojiBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  emojiText: { fontSize: 16 },
});
