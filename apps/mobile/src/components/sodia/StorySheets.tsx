import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Heart, Send, Trash2 } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { Modal } from "../common/Modal";
import { Avatar } from "../common/Avatar";
import { formatTimeAgo } from "../../services/messagingService";
import * as social from "../../services/storySocialService";
import { useStorySocial } from "../../store/storySocialStore";
import { MentionText } from "./MentionText";

/** A sheet over the story, from the bottom. */
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const { colors } = useThemeStore();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, { backgroundColor: colors.bgCard }]}>
          <View style={[styles.handle, { backgroundColor: colors.borderColor }]} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Comments on a story: everyone who can see the story sees them. You remove your own; the author, any. */
export function StoryCommentsSheet({
  storyId,
  myId,
  isOwnStory,
  onClose,
}: {
  storyId: string;
  myId: string;
  isOwnStory: boolean;
  onClose: () => void;
}) {
  const { colors } = useThemeStore();
  const bump = useStorySocial((state) => state.bumpComments);
  const [comments, setComments] = useState<social.StoryComment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  useEffect(() => {
    void social.loadStoryComments(storyId).then((r) => (r.ok ? setComments(r.data) : setError(r.message)));
  }, [storyId]);
  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setText("");
    const result = await social.addStoryComment(storyId, body);
    if (!result.ok) {
      setText(body);
      setError(result.message);
      return;
    }
    setError(null);
    bump(storyId, 1);
    const mine = {
      id: result.data,
      storyId,
      userId: myId,
      name: "You",
      avatar: null,
      text: body,
      createdAt: new Date().toISOString(),
    };
    setComments((list) => [...(list ?? []), mine]);
  };
  const remove = async (id: string) => {
    const result = await social.deleteStoryComment(id);
    if (!result.ok) return setError(result.message);
    bump(storyId, -1);
    setComments((list) => (list ?? []).filter((c) => c.id !== id));
  };
  return (
    <Sheet title="Comments" onClose={onClose}>
      <View style={styles.list}>
        {comments === null ? (
          <Text style={[styles.note, { color: colors.textMuted }]}>{error ?? "Loading…"}</Text>
        ) : comments.length === 0 ? (
          <Text style={[styles.note, { color: colors.textMuted }]}>No comments yet. Start the conversation.</Text>
        ) : (
          <FlashList
            data={comments}
            keyExtractor={(c) => c.id}
            renderItem={({ item }) => (
              <View style={styles.row}>
                <Avatar uri={item.avatar} name={item.name} size={32} />
                <View style={styles.meta}>
                  <Text style={[styles.name, { color: colors.textPrimary }]}>
                    {item.name}{" "}
                    <Text style={[styles.time, { color: colors.textMuted }]}>{formatTimeAgo(item.createdAt)}</Text>
                  </Text>
                  <MentionText text={item.text} style={[styles.body, { color: colors.textPrimary }]} />
                </View>
                {(item.userId === myId || isOwnStory) && (
                  <TouchableOpacity
                    onPress={() => void remove(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel="Delete comment"
                  >
                    <Trash2 size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>
            )}
          />
        )}
      </View>
      {comments !== null && error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={[styles.inputRow, { borderTopColor: colors.borderColor }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Add a comment…"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.textPrimary, backgroundColor: colors.bgInput }]}
          maxLength={300}
          onSubmitEditing={() => void send()}
          returnKeyType="send"
          accessibilityLabel="Comment on story"
        />
        <TouchableOpacity onPress={() => void send()} accessibilityRole="button" accessibilityLabel="Post comment">
          <Send size={22} color={colors.accent} />
        </TouchableOpacity>
      </View>
    </Sheet>
  );
}

/** Who viewed your story, newest first; a heart marks those who liked it. Only you see this. */
export function StoryViewersSheet({ storyId, onClose }: { storyId: string; onClose: () => void }) {
  const { colors } = useThemeStore();
  const [viewers, setViewers] = useState<social.StoryViewer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void social.loadStoryViewers(storyId).then((r) => (r.ok ? setViewers(r.data) : setError(r.message)));
  }, [storyId]);
  return (
    <Sheet title={viewers ? `Seen by ${viewers.length}` : "Seen by"} onClose={onClose}>
      <View style={styles.list}>
        {viewers === null ? (
          <Text style={[styles.note, { color: colors.textMuted }]}>{error ?? "Loading…"}</Text>
        ) : viewers.length === 0 ? (
          <Text style={[styles.note, { color: colors.textMuted }]}>No one has seen this story yet.</Text>
        ) : (
          <FlashList
            data={viewers}
            keyExtractor={(v) => v.userId}
            renderItem={({ item }) => (
              <View style={styles.row}>
                <Avatar uri={item.avatar} name={item.name} size={40} />
                <View style={styles.meta}>
                  <Text style={[styles.name, { color: colors.textPrimary }]}>{item.name}</Text>
                  <Text style={[styles.time, { color: colors.textMuted }]}>{formatTimeAgo(item.viewedAt)}</Text>
                </View>
                {item.liked ? (
                  <View accessible accessibilityLabel="Liked your story">
                    <Heart size={18} color="#FF3040" fill="#FF3040" />
                  </View>
                ) : null}
              </View>
            )}
          />
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: { height: "62%", borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingBottom: 10 },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, marginTop: 8 },
  title: { fontSize: 15, fontWeight: "700", textAlign: "center", paddingVertical: 12 },
  list: { flex: 1 },
  note: { textAlign: "center", padding: 24, fontSize: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  meta: { flex: 1 },
  name: { fontSize: 14, fontWeight: "600" },
  time: { fontSize: 12, fontWeight: "400" },
  body: { fontSize: 14, marginTop: 2, lineHeight: 19 },
  error: { color: "#E5484D", fontSize: 12, textAlign: "center", paddingBottom: 6 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  input: { flex: 1, height: 42, borderRadius: 21, paddingHorizontal: 16, fontSize: 16 },
});
