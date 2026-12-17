import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Plus, Users } from "lucide-react-native";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useThemeStore } from "../../theme/theme";
import { useFeedStore } from "../../store/feedStore";
import { OWN_STORY_ID } from "../../lib/stories";
import { Avatar } from "../common/Avatar";
import { EmptyState } from "../common/EmptyState";
import { useRequireAccount } from "../../hooks/useRequireAccount";
import { haptics } from "../../lib/haptics";
import { TenStateView } from "../common/TenStateView";
import { createLoadingState, createSuccessState } from "sodia-core";
import { SodiaPostCard } from "./SodiaPostCard";
import { BusinessPostCard } from "./BusinessPostCard";
import { useBusinessFeed } from "../../hooks/useBusinessFeed";
import { usePeopleFeed } from "../../hooks/usePeopleFeed";

interface SodiaFeedProps {
  onPressFacilityCTA?: (facilityId: string) => void;
  onOpenCreatePost?: () => void;
  onOpenStoryCamera?: () => void;
  onOpenStory?: (storyId: string) => void;
  onOpenComments?: (postId: string) => void;
  onPressAuthor?: (userId: string, name: string, avatar?: string | null) => void;
  /** Opens the events list, from a business post about an event. */
  onOpenEvents?: () => void;
}

export function SodiaFeed({
  onPressFacilityCTA,
  onOpenCreatePost,
  onOpenStoryCamera,
  onOpenStory,
  onOpenComments,
  onPressAuthor,
  onOpenEvents,
}: SodiaFeedProps) {
  const { profile, userStory, isGuest, facilities } = useEcosystemStore();
  const business = useBusinessFeed(!isGuest);
  const people = usePeopleFeed(!isGuest);
  // People's posts and business posts, newest first.
  const items = [
    ...people.posts.map((post) => ({ kind: "person" as const, at: post.created_at ?? "", post })),
    ...business.posts.map((row) => ({ kind: "business" as const, at: row.published_at, row })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  // A business name opens its sheet only when it is a venue the app lists.
  const openBusiness = (facilityId: string) => {
    if (facilities.some((f) => f.id === facilityId)) onPressFacilityCTA?.(facilityId);
  };
  const { colors } = useThemeStore();
  const { likedPostIds, joinedChallengeIds, toggleLike, toggleChallenge, deletePost, lastError, clearError } =
    useFeedStore();

  const requireAccount = useRequireAccount();
  const likePost = (id: string) => {
    if (!requireAccount("like posts")) return;
    haptics.impact();
    toggleLike(id);
  };
  const joinChallenge = (id: string) => {
    if (requireAccount("join a challenge")) toggleChallenge(id);
  };

  const handleDelete = (id: string) => void deletePost(id);

  // Other people's stories will come from the server; for now the tray holds only your own.
  const stories = [
    { id: OWN_STORY_ID, name: "Your Story", isMe: true, hasStory: !!userStory, image: profile.avatar_url },
  ];

  // The empty feed has its own message above; the state view covers loading and errors.
  const feedState = people.loading && items.length === 0 ? createLoadingState() : createSuccessState(items);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bgScreen }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. STORIES TRAY */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.storiesTray, { borderBottomColor: colors.borderColor }]}
        contentContainerStyle={styles.storiesContainer}
      >
        {stories.map((st) => (
          <TouchableOpacity
            key={st.id}
            onPress={() => {
              if (st.isMe && !st.hasStory) {
                onOpenStoryCamera?.();
              } else {
                onOpenStory?.(st.id);
              }
            }}
            style={styles.storyItem}
          >
            <View
              style={[
                styles.storyRing,
                { borderColor: colors.borderColor },
                st.hasStory && styles.storyRingActive,
                st.isMe && !st.hasStory && { borderColor: colors.borderLight },
              ]}
            >
              <Avatar uri={st.image} name={profile.name} size={58} style={styles.storyAvatar} />
              {st.isMe && (
                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation();
                    onOpenStoryCamera?.();
                  }}
                  style={[styles.storyAddBadge, { borderColor: colors.bgScreen }]}
                >
                  <Plus size={11} color="#FFFFFF" strokeWidth={3.5} />
                </TouchableOpacity>
              )}
            </View>
            <Text numberOfLines={1} style={[styles.storyLabel, { color: colors.textSecondary }]}>
              {st.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* 2. FEED POSTS */}
      {lastError ? (
        <TouchableOpacity onPress={clearError} style={styles.notice} accessibilityRole="alert">
          <Text style={[styles.noticeText, { color: "#F87171" }]}>{lastError} Tap to dismiss.</Text>
        </TouchableOpacity>
      ) : null}
      {people.failed ? (
        <TouchableOpacity onPress={() => void people.refresh()} style={styles.notice} accessibilityRole="button">
          <Text style={[styles.noticeText, { color: colors.textMuted }]}>Couldn't load posts. Tap to retry.</Text>
        </TouchableOpacity>
      ) : null}
      {business.failed ? (
        <TouchableOpacity onPress={() => void business.refresh()} style={styles.notice} accessibilityRole="button">
          <Text style={[styles.noticeText, { color: colors.textMuted }]}>
            Couldn't load news from businesses you follow. Tap to retry.
          </Text>
        </TouchableOpacity>
      ) : null}
      {items.length === 0 && !people.loading && (
        <EmptyState
          icon={Users}
          title="Your feed is empty"
          body="Share a workout or a photo. Follow a venue on its page to see its news here too."
          actionLabel="Create a post"
          onAction={onOpenCreatePost}
        />
      )}
      <TenStateView state={feedState} onRetry={onOpenCreatePost}>
        {() => (
          <View style={styles.feedList}>
            {items.map(({ kind, ...item }) =>
              kind === "business" && "row" in item ? (
                <BusinessPostCard
                  key={`b_${item.row.post_id}`}
                  post={item.row}
                  onOpenBusiness={openBusiness}
                  onOpenEvents={onOpenEvents}
                />
              ) : "post" in item ? (
                <SodiaPostCard
                  key={item.post.id}
                  post={item.post}
                  profileAvatar={profile.avatar_url}
                  isLiked={likedPostIds[item.post.id] ?? false}
                  isOwn={item.post.user_id === profile.id}
                  isChallengeJoined={
                    joinedChallengeIds[
                      String((item.post.stamp as { challengeId?: string } | null)?.challengeId ?? item.post.id)
                    ] ?? false
                  }
                  commentCount={item.post.comments_count ?? 0}
                  onToggleLike={likePost}
                  onToggleChallenge={joinChallenge}
                  onDelete={handleDelete}
                  onOpenComments={onOpenComments}
                  onPressFacilityCTA={onPressFacilityCTA}
                  onPressAuthor={onPressAuthor}
                />
              ) : null,
            )}
          </View>
        )}
      </TenStateView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { paddingBottom: 110, paddingTop: 10 },
  storiesTray: { flexGrow: 0, borderBottomWidth: 1 },
  storiesContainer: { paddingHorizontal: 16, gap: 14, paddingBottom: 14 },
  storyItem: { alignItems: "center", width: 68 },
  storyRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    padding: 2,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  storyRingActive: { borderColor: "#E11D48" },
  storyAvatar: { width: "100%", height: "100%", borderRadius: 28 },
  storyAddBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#E11D48",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  storyLabel: { fontSize: 11, fontWeight: "600", marginTop: 5, textAlign: "center" },
  feedList: { gap: 18, marginTop: 12 },
  notice: { minHeight: 44, justifyContent: "center", paddingHorizontal: 16 },
  noticeText: { fontSize: 12 },
});
