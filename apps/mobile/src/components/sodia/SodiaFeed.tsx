import React, { useEffect, useState } from "react";
import { AppState, View, Text, TouchableOpacity } from "react-native";
import { FlashList, type ViewToken } from "@shopify/flash-list";
import { Users } from "../../theme/icons";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useThemeStore } from "../../theme/theme";
import { useFeedStore } from "../../store/feedStore";
import { useStoriesStore } from "../../store/storiesStore";
import { EmptyState } from "../common/EmptyState";
import { useRequireAccount } from "../../hooks/useRequireAccount";
import { haptics } from "../../lib/haptics";
import { TenStateView } from "../common/TenStateView";
import { createLoadingState, createSuccessState } from "sodia-core";
import { SodiaPostCard } from "./SodiaPostCard";
import { StoryTray } from "./StoryTray";
import { BusinessPostCard } from "./BusinessPostCard";
import { useBusinessFeed } from "../../hooks/useBusinessFeed";
import { styles } from "./SodiaFeed.styles";
import { usePeopleFeed } from "../../hooks/usePeopleFeed";
import { ReportSheetHost } from "../safety/ReportSheet";
import { Refreshable } from "../common/Refreshable";

/** A post counts as on screen when at least 60% of it shows, as Instagram's feed decides which video plays. */
const VIEWABLE = { itemVisiblePercentThreshold: 60 };
const FeedGap = () => <View style={styles.feedGap} />;
type Viewable = ViewToken<{ kind: string; post?: { id: string; stamp: unknown } }>;
/** The first video post that is mostly on screen: the one that plays. */
const firstVideo = (tokens: readonly Viewable[]): string | null =>
  tokens.find((t) => t.item?.post && (t.item.post.stamp as { type?: string } | null)?.type === "reel")?.item?.post
    ?.id ?? null;
import { useFeedScroll } from "../../hooks/useFeedScroll";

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
  const { profile, isGuest, facilities } = useEcosystemStore();
  const refreshStories = useStoriesStore((state) => state.refresh);
  // On opening, and each time the app comes back to the screen: new stories in, expired ones out.
  useEffect(() => {
    if (isGuest) return;
    void refreshStories();
    const foreground = AppState.addEventListener("change", (next) => {
      if (next === "active") void refreshStories();
    });
    return () => foreground.remove();
  }, [isGuest, refreshStories]);
  const business = useBusinessFeed(!isGuest);
  const people = usePeopleFeed(!isGuest);
  // People's posts and business posts, newest first.
  const hiddenPostIds = useFeedStore((state) => state.hiddenPostIds);
  const items = [
    ...people.posts
      .filter((post) => !hiddenPostIds[post.id])
      .map((post) => ({ kind: "person" as const, at: post.created_at ?? "", post })),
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

  // The empty feed has its own message above; the state view covers loading and errors.
  // The video post now on screen: it plays muted; others pause.
  const [onScreen, setOnScreen] = useState<string | null>(null);
  const feedState = people.loading && items.length === 0 ? createLoadingState() : createSuccessState(items);

  const refreshAll = () => Promise.all([people.refresh(), business.refresh(), refreshStories()]);
  const scroll = useFeedScroll<(typeof items)[number]>(!isGuest, refreshAll);
  return (
    <>
      <Refreshable onRefresh={refreshAll}>
        <FlashList
          ref={scroll.ref}
          onScroll={scroll.onScroll}
          style={[styles.container, { backgroundColor: colors.bgScreen }]}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          data={feedState.status === "success" ? items : []}
          keyExtractor={(item) => (item.kind === "business" ? `b_${item.row.post_id}` : item.post.id)}
          getItemType={(item) => item.kind}
          ItemSeparatorComponent={FeedGap}
          onViewableItemsChanged={({ viewableItems }) => setOnScreen(firstVideo(viewableItems))}
          viewabilityConfig={VIEWABLE}
          ListHeaderComponent={
            <View style={styles.feedHeader}>
              {/* 1. STORIES TRAY */}
              <StoryTray
                me={{ id: profile.id, name: profile.name ?? "", avatar: profile.avatar_url }}
                onOpenStory={(id) => onOpenStory?.(id)}
                onOpenCamera={() => onOpenStoryCamera?.()}
                onOpenPerson={(id, name, avatar) => onPressAuthor?.(id, name, avatar)}
              />
              {lastError ? (
                <TouchableOpacity onPress={clearError} style={styles.notice} accessibilityRole="alert">
                  <Text style={[styles.noticeText, { color: "#F87171" }]}>{lastError} Tap to dismiss.</Text>
                </TouchableOpacity>
              ) : null}
              {people.failed ? (
                <TouchableOpacity
                  onPress={() => void people.refresh()}
                  style={styles.notice}
                  accessibilityRole="button"
                >
                  <Text style={[styles.noticeText, { color: colors.textMuted }]}>
                    Couldn't load posts. Tap to retry.
                  </Text>
                </TouchableOpacity>
              ) : null}
              {business.failed ? (
                <TouchableOpacity
                  onPress={() => void business.refresh()}
                  style={styles.notice}
                  accessibilityRole="button"
                >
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
              {feedState.status !== "success" ? (
                <TenStateView state={feedState} onRetry={onOpenCreatePost} skeleton="posts">
                  {() => null}
                </TenStateView>
              ) : null}
            </View>
          }
          renderItem={({ item }) =>
            item.kind === "business" ? (
              <BusinessPostCard post={item.row} onOpenBusiness={openBusiness} onOpenEvents={onOpenEvents} />
            ) : (
              <SodiaPostCard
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
                isActive={item.post.id === onScreen}
              />
            )
          }
        />
      </Refreshable>
      <ReportSheetHost scope="feed" />
    </>
  );
}
