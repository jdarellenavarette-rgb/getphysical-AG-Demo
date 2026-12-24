import { FlashList } from "@shopify/flash-list";
import React, { useEffect, useState } from "react";
import {
  Animated,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Modal } from "../common/Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "../../theme/icons";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useThemeStore } from "../../theme/theme";
import { useFeedStore } from "../../store/feedStore";
import { useCommentsStore, type FeedComment } from "../../store/commentsStore";
import { CommentRow } from "./CommentRow";
import { Avatar } from "../common/Avatar";
import { useRequireAccount } from "../../hooks/useRequireAccount";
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
  const { commentsByPost, addComment, deleteComment, loadComments, toggleCommentLike } = useCommentsStore();
  const posts = useFeedStore((state) => state.posts);
  const [replyTo, setReplyTo] = useState<FeedComment | null>(null);
  const requireAccount = useRequireAccount();
  const [commentText, setCommentText] = useState("");
  const safety = useSafetyActions("comments");
  const [menu, setMenu] = useState<MenuAction[] | null>(null);
  // Comments from someone I blocked leave at once (the account hides them from then on).
  const comments = (postId ? (commentsByPost[postId] ?? []) : []).filter((c) => !safety.isBlocked(c.userId));
  const post = posts.find((p) => p.id === postId);
  const postAuthorId = post?.user_id;
  const commentsOff = post?.comments_off ?? false;
  // Each comment, then its replies under it, as on Instagram.
  const threaded = comments
    .filter((c) => !c.parentId)
    .flatMap((c) => [c, ...comments.filter((r) => r.parentId === c.id)]);

  // The comments as the account holds them, each time the sheet opens.
  useEffect(() => {
    if (visible && postId && !postId.startsWith("local_")) void loadComments(postId);
    setReplyTo(null);
  }, [visible, postId, loadComments]);

  const handlePost = () => {
    const text = commentText.trim();
    if (!text || !postId || !requireAccount("comment")) return;
    setCommentText("");
    const parentId = replyTo ? (replyTo.parentId ?? replyTo.id) : null;
    setReplyTo(null);
    // Not posted: the words come back to the box.
    void addComment(postId, text, parentId).then((posted) => {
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
          <FlashList
            style={styles.commentsList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            data={threaded}
            keyExtractor={(c) => c.id}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>No comments yet. Be the first.</Text>
            }
            renderItem={({ item: c }) => (
              <CommentRow
                comment={c}
                isReply={!!c.parentId}
                canDelete={c.userId === profile.id || postAuthorId === profile.id}
                canReport={c.userId !== profile.id}
                onOpenAuthor={() => openAuthor(c.userId, c.author, c.avatar)}
                onReply={() => {
                  setReplyTo(c);
                  setCommentText(`@${c.author.replace(/\s+/g, "")} `);
                }}
                onLike={() => postId && requireAccount("like comments") && toggleCommentLike(postId, c.id)}
                onReport={() =>
                  setMenu(safety.actionsFor("COMMENT", c.id, { id: c.userId, name: c.author, avatar: c.avatar }))
                }
                onDelete={() => postId && void deleteComment(postId, c.id)}
                onLeave={onClose}
              />
            )}
          />

          {commentsOff ? (
            <Text style={[styles.offNote, { color: colors.textMuted, borderTopColor: colors.borderColor }]}>
              Comments are turned off for this post.
            </Text>
          ) : (
            <>
              {replyTo && (
                <View style={[styles.replyBar, { borderTopColor: colors.borderColor }]}>
                  <Text style={[styles.replyBarText, { color: colors.textMuted }]}>Replying to {replyTo.author}</Text>
                  <TouchableOpacity
                    onPress={() => setReplyTo(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Cancel reply"
                  >
                    <X size={14} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              )}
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
                    <Text style={[styles.postBtnText, { color: colors.accent }]}>Post</Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          )}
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
  offNote: { textAlign: "center", fontSize: 13, paddingVertical: 16, borderTopWidth: 1 },
  replyBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  replyBarText: { fontSize: 12 },
  emojiRow: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 8, borderTopWidth: 1 },
  emojiBtn: { padding: 6 },
  emojiChar: { fontSize: 18 },
  inputBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 6, gap: 10 },
  inputAvatar: { width: 32, height: 32, borderRadius: 16 },
  textInput: { flex: 1, height: 38, borderRadius: 19, paddingHorizontal: 14, fontSize: 13 },
  postBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  postBtnText: { fontSize: 13, fontWeight: "700" },
});
