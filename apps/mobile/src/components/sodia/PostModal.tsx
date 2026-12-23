import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SodiaPostRow } from "sodia-core";
import { ArrowLeft } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { Modal } from "../common/Modal";
import { Refreshable } from "../common/Refreshable";
import { SodiaPostCard } from "./SodiaPostCard";
import { loadPost } from "../../services/feedService";
import { useFeedStore } from "../../store/feedStore";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { usePersonSheet } from "../../store/personSheetStore";
import { athleteProfileFromPost } from "../../lib/athleteProfile";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";

/** One post on its own screen, as opened from Activity: like it, read its comments, open its author. */
export function PostModal({
  postId,
  onClose,
  onOpenComments,
}: {
  postId: string | null;
  onClose: () => void;
  onOpenComments: (postId: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeStore();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const profile = useEcosystemStore((state) => state.profile);
  const { likedPostIds, joinedChallengeIds, toggleLike, toggleChallenge, deletePost } = useFeedStore();
  const showPerson = usePersonSheet((state) => state.show);
  const [post, setPost] = useState<SodiaPostRow | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!postId) return;
    const result = await loadPost(postId);
    if (result.ok) {
      setPost(result.data);
      setError(null);
    } else setError(result.message);
  }, [postId]);

  useEffect(() => {
    setPost(undefined);
    void load();
  }, [load]);

  return (
    <Modal visible={!!postId} animationType="slide" onRequestClose={onClose}>
      <View {...edgeBack} style={[styles.screen, { backgroundColor: colors.bgScreen, paddingTop: insets.top + 6 }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
            <ArrowLeft size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Post</Text>
        </View>
        {error ? (
          <TouchableOpacity onPress={() => void load()} accessibilityRole="button">
            <Text style={[styles.note, { color: colors.textMuted }]}>{error} Tap to retry.</Text>
          </TouchableOpacity>
        ) : post === undefined ? (
          <Text style={[styles.note, { color: colors.textMuted }]}>Loading…</Text>
        ) : post === null ? (
          <Text style={[styles.note, { color: colors.textMuted }]}>This post is no longer available.</Text>
        ) : (
          <Refreshable onRefresh={load}>
            <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
              <SodiaPostCard
                post={post}
                profileAvatar={profile.avatar_url}
                isLiked={likedPostIds[post.id] ?? false}
                isOwn={post.user_id === profile.id}
                isChallengeJoined={joinedChallengeIds[post.id] ?? false}
                commentCount={post.comments_count ?? 0}
                onToggleLike={toggleLike}
                onToggleChallenge={toggleChallenge}
                onDelete={(id) => {
                  void deletePost(id);
                  onClose();
                }}
                onOpenComments={onOpenComments}
                onPressAuthor={(id, name, avatar) => {
                  onClose();
                  showPerson(athleteProfileFromPost(id, name, avatar ?? null));
                }}
              />
            </ScrollView>
          </Refreshable>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingBottom: 6 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "700" },
  note: { fontSize: 14, textAlign: "center", padding: 24 },
});
