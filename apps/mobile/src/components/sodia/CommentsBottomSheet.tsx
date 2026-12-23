import React, { useEffect, useState } from "react";
import {
  Animated,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Modal } from "../common/Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, Trash2, Flag } from "../../theme/icons";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useThemeStore } from "../../theme/theme";
import { useFeedStore } from "../../store/feedStore";
import { Avatar } from "../common/Avatar";
import { useRequireAccount } from "../../hooks/useRequireAccount";
import { formatTimeAgo } from "../../services/messagingService";
import { SODIA_FIELD_LIMITS } from "sodia-core";
import { SheetBackdrop, SheetGrabber } from "../common/SheetParts";
import { useSwipeDownToClose } from "../../hooks/useDismissGestures";
import { ActionMenu, type MenuAction } from "../safety/ActionMenu";
import { ReportSheetHost } from "../safety/ReportSheet";
import { useSafetyActions } from "../../hooks/useSafetyActions";
import { usePersonSheet } from "../../store/personSheetStore";
import { athleteProfileFromPost } from "../../lib/athleteProfile";

interface CommentsBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  /** The post whose comments are shown. */
  postId: string | null;
}

export function CommentsBottomSheet({ visible, onClose, postId }: CommentsBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const { profile } = useEcosystemStore();
  const { colors } = useThemeStore();
  const swipe = useSwipeDownToClose(() => onClose());
  const showPerson = usePersonSheet((state) => state.show);
  const openAuthor = (id: string, name: string, avatar: string | null | undefined) => {
    onClose();
    showPerson(athleteProfileFromPost(id, name, avatar ?? null));
  };
  const { commentsByPost, posts, addComment, deleteComment, loadComments } = useFeedStore();
  const requireAccount = useRequireAccount();
  const [commentText, setCommentText] = useState("");
  const safety = useSafetyActions("comments");
  const [menu, setMenu] = useState<MenuAction[] | null>(null);
  // Comments from someone I blocked leave at once (the account hides them from then on).
  const comments = (postId ? (commentsByPost[postId] ?? []) : []).filter((c) => !safety.isBlocked(c.userId));
  const postAuthorId = posts.find((p) => p.id === postId)?.user_id;

  // The comments as the account holds them, each time the sheet opens.
  useEffect(() => {
    if (visible && postId && !postId.startsWith("local_")) void loadComments(postId);
  }, [visible, postId, loadComments]);

  const handlePost = () => {
    const text = commentText.trim();
    if (!text || !postId || !requireAccount("comment")) return;
    setCommentText("");
    // Not posted: the words come back to the box.
    void addComment(postId, text).then((posted) => {
      if (!posted) setCommentText((current) => current || text);
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <SheetBackdrop onPress={onClose} />
        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: colors.bgCard,
              borderColor: colors.borderColor,
              borderWidth: 1,
              paddingBottom: Math.max(insets.bottom, 16),
            },
            swipe.sheetStyle,
          ]}
        >
          <SheetGrabber panHandlers={swipe.panHandlers} />
          {/* HEADER */}
          <View style={[styles.header, { borderBottomColor: colors.borderColor }]}>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Comments ({comments.length})</Text>
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtn}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityRole="button"
                accessibilityLabel="Close comments"
              >
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          </View>

          {/* COMMENTS LIST */}
          <ScrollView style={styles.commentsList} showsVerticalScrollIndicator={false}>
            {comments.length === 0 && (
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>No comments yet. Be the first.</Text>
            )}
            {comments.map((c) => (
              <View key={c.id} style={styles.commentItem}>
                <TouchableOpacity
                  onPress={() => openAuthor(c.userId, c.author, c.avatar)}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${c.author}'s profile`}
                >
                  <Avatar uri={c.avatar} name={c.author} size={34} style={styles.commentAvatar} />
                </TouchableOpacity>
                <View style={styles.commentBody}>
                  <View style={styles.authorRow}>
                    <Text
                      onPress={() => openAuthor(c.userId, c.author, c.avatar)}
                      style={[styles.commentAuthor, { color: colors.textPrimary }]}
                    >
                      {c.author}
                    </Text>
                    <Text style={[styles.commentTime, { color: colors.textMuted }]}>{formatTimeAgo(c.createdAt)}</Text>
                  </View>
                  <Text style={[styles.commentText, { color: colors.textSecondary }]}>{c.text}</Text>
                  <View style={styles.commentLinks}>
                    <TouchableOpacity onPress={() => setCommentText(`@${c.author} `)} style={styles.replyTrigger}>
                      <Text style={[styles.replyText, { color: colors.textMuted }]}>Reply</Text>
                    </TouchableOpacity>
                    {c.userId !== profile.id && !c.id.startsWith("local_") && (
                      <TouchableOpacity
                        onPress={() =>
                          setMenu(
                            safety.actionsFor("COMMENT", c.id, { id: c.userId, name: c.author, avatar: c.avatar }),
                          )
                        }
                        style={styles.replyTrigger}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityRole="button"
                        accessibilityLabel={`Report or block, comment by ${c.author}`}
                      >
                        <Flag size={12} color={colors.textMuted} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
                {(c.userId === profile.id || postAuthorId === profile.id) && !c.id.startsWith("local_") ? (
                  <TouchableOpacity
                    onPress={() => postId && void deleteComment(postId, c.id)}
                    style={styles.likeBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityRole="button"
                    accessibilityLabel="Delete comment"
                  >
                    <Trash2 size={14} color={colors.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </ScrollView>

          {/* EMOJI SHORTCUT STRIP */}
          <View style={[styles.emojiRow, { borderTopColor: colors.borderColor }]}>
            {["🔥", "💪", "👏", "❤️", "⚡"].map((emoji) => (
              <TouchableOpacity
                key={emoji}
                onPress={() => setCommentText((prev) => prev + emoji)}
                style={styles.emojiBtn}
              >
                <Text style={styles.emojiChar}>{emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* INPUT BAR */}
          <View style={styles.inputBar}>
            <Avatar uri={profile.avatar_url} name={profile.name} size={32} style={styles.inputAvatar} />
            <TextInput
              style={[styles.textInput, { backgroundColor: colors.bgInput, color: colors.textPrimary }]}
              placeholder="Add a comment..."
              placeholderTextColor={colors.textMuted}
              value={commentText}
              onChangeText={setCommentText}
              onSubmitEditing={handlePost}
              returnKeyType="send"
              maxLength={SODIA_FIELD_LIMITS.COMMENT_MAX_CHARS}
              accessibilityLabel="Comment"
            />
            {commentText.trim().length > 0 && (
              <TouchableOpacity onPress={handlePost} style={styles.postBtn}>
                <Text style={styles.postBtnText}>Post</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
      <ActionMenu actions={menu} onClose={() => setMenu(null)} />
      <ReportSheetHost scope="comments" />
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" },
  sheetContainer: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "75%", paddingBottom: 20 },
  header: { alignItems: "center", paddingVertical: 12, borderBottomWidth: 1 },
  titleRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  title: { fontSize: 14, fontWeight: "700" },
  closeBtn: { padding: 4 },
  commentsList: { padding: 16 },
  emptyText: { textAlign: "center", fontSize: 13, paddingVertical: 24 },
  commentItem: { flexDirection: "row", marginBottom: 16, alignItems: "flex-start" },
  commentAvatar: { width: 34, height: 34, borderRadius: 17, marginTop: 2 },
  commentBody: { flex: 1, marginLeft: 12 },
  pinnedRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 2 },
  pinnedText: { color: "#F59E0B", fontSize: 10, fontWeight: "600" },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  commentAuthor: { fontSize: 13, fontWeight: "600" },
  commentTime: { fontSize: 11 },
  commentText: { fontSize: 13, marginTop: 4, lineHeight: 18 },
  commentLinks: { flexDirection: "row", alignItems: "center", gap: 14 },
  replyTrigger: { marginTop: 4 },
  replyText: { fontSize: 11, fontWeight: "600" },
  likeBtn: { alignItems: "center", paddingHorizontal: 6, paddingTop: 6 },
  emojiRow: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 8, borderTopWidth: 1 },
  emojiBtn: { padding: 6 },
  emojiChar: { fontSize: 18 },
  inputBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 6, gap: 10 },
  inputAvatar: { width: 32, height: 32, borderRadius: 16 },
  textInput: { flex: 1, height: 38, borderRadius: 19, paddingHorizontal: 14, fontSize: 13 },
  postBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  postBtnText: { color: "#D0007A", fontSize: 13, fontWeight: "700" },
});
