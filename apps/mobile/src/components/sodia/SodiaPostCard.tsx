import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { MapPin, MoreHorizontal, Trophy, Tag } from "../../theme/icons";
import type { SodiaPostRow } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { StoryAvatar } from "./StoryAvatar";
import { DoubleTapLike } from "./DoubleTapLike";
import { formatTimeAgo } from "../../services/messagingService";
import { styles } from "./SodiaPostCard.styles";
import { AdBanner, ChallengeBanner, PostActions, ReelBody } from "./PostCardParts";
import { ActionMenu, type MenuAction } from "../safety/ActionMenu";
import { sharePostLink, usePostMenu } from "../../hooks/usePostMenu";
import { EditCaptionModal } from "./EditCaptionModal";
import { PhotoViewer } from "../profile/PhotoViewer";
import { PhotoCarousel } from "./PhotoCarousel";
import { MentionText } from "./MentionText";
import { PeopleListModal } from "../profile/PeopleListModal";

interface SodiaPostCardProps {
  post: SodiaPostRow;
  profileAvatar?: string | null;
  isLiked: boolean;
  /** True when the signed-in person wrote this post. */
  isOwn: boolean;
  isChallengeJoined: boolean;
  commentCount: number;
  onToggleLike: (id: string) => void;
  onToggleChallenge: (challengeId: string) => void;
  onDelete: (id: string) => void;
  onOpenComments?: (postId: string) => void;
  onPressFacilityCTA?: (facilityId: string) => void;
  onPressAuthor?: (userId: string, name: string, avatar?: string | null) => void;
  /** The feed's on-screen post: its video plays muted; off screen it pauses. */
  isActive?: boolean;
}

const HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 };

export function SodiaPostCard({
  post,
  profileAvatar,
  isLiked,
  isOwn,
  isChallengeJoined,
  commentCount,
  onToggleLike,
  onToggleChallenge,
  onDelete,
  onOpenComments,
  onPressFacilityCTA,
  onPressAuthor,
  isActive,
}: SodiaPostCardProps) {
  const { colors } = useThemeStore();
  const [menu, setMenu] = useState<MenuAction[] | null>(null);
  const [viewing, setViewing] = useState(false);
  const photos = post.media_urls?.length ? post.media_urls : post.media_url ? [post.media_url] : [];
  const [photoIndex, setPhotoIndex] = useState(0);
  const [likersOpen, setLikersOpen] = useState(false);

  const facTag =
    post.facility_tag && typeof post.facility_tag === "object" && !Array.isArray(post.facility_tag)
      ? (post.facility_tag as Record<string, string | number>)
      : null;
  const stampObj =
    post.stamp && typeof post.stamp === "object" && !Array.isArray(post.stamp)
      ? (post.stamp as Record<string, string | number | boolean>)
      : null;

  const postType = (stampObj?.type as string) || (post.media_url ? "photo" : "status");
  const isReel = postType === "reel";
  const isChallenge = postType === "challenge";
  const isAd = postType === "ad";
  const isStatus = postType === "status" || !post.media_url;
  const likes = (post.likes_count ?? 0) + (isLiked ? 1 : 0);
  const challengeId = String(stampObj?.challengeId ?? post.id);
  // Only what the challenge itself states: no invented counts.
  const challengeMeta = [
    stampObj?.benchmark != null ? String(stampObj.benchmark) : null,
    stampObj?.participantsCount != null ? `${String(stampObj.participantsCount)} Athletes` : null,
    stampObj?.daysLeft != null ? `${String(stampObj.daysLeft)} Days Left` : null,
  ]
    .filter((part): part is string => part !== null)
    .join(" • ");

  const sharePost = () => sharePostLink(post);

  const postMenu = usePostMenu(post, isOwn, onDelete, sharePost);
  const openOptions = () => setMenu(postMenu.actions());

  return (
    <View style={[styles.postCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      {/* 1. AUTHOR ROW */}
      <View style={styles.postTopBar}>
        <TouchableOpacity
          onPress={() => onPressAuthor?.(post.user_id ?? "", post.author_name ?? "Athlete", post.author_avatar)}
          style={{ flexDirection: "row", alignItems: "center", flex: 1 }}
        >
          <StoryAvatar
            userId={post.user_id}
            uri={post.author_avatar ?? (isOwn ? profileAvatar : null)}
            name={post.author_name}
            size={36}
          />
          <View style={styles.postAuthorInfo}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Text style={[styles.postAuthorName, { color: colors.textPrimary }]}>{post.author_name}</Text>
              {isAd && (
                <View style={[styles.sponsoredBadge, { backgroundColor: colors.bgCardSecondary }]}>
                  <Text style={[styles.sponsoredText, { color: colors.textMuted }]}>Sponsored</Text>
                </View>
              )}
            </View>
            <Text style={[styles.postSubtitle, { color: colors.textMuted }]}>
              {facTag ? `${String(facTag.name)} • ` : ""}
              {isAd ? "Promoted" : formatTimeAgo(post.created_at)}
            </Text>
          </View>
        </TouchableOpacity>
        {!isAd && (
          <TouchableOpacity
            onPress={openOptions}
            style={styles.moreBtn}
            hitSlop={HIT_SLOP}
            accessibilityRole="button"
            accessibilityLabel="Post options"
          >
            <MoreHorizontal size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* 2. MEDIA / CONTENT BODY */}
      {isStatus ? (
        <View
          style={[
            styles.statusPostCard,
            typeof stampObj?.bgColor === "string" && { backgroundColor: stampObj.bgColor },
          ]}
        >
          <Text style={styles.statusPostText}>"{post.content}"</Text>
          <Text style={styles.statusAuthorSign}>— {post.author_name}</Text>
        </View>
      ) : isReel ? (
        <ReelBody stamp={stampObj} mediaUrl={post.media_url} active={isActive} />
      ) : (
        <DoubleTapLike
          onLike={() => !isLiked && onToggleLike(post.id)}
          onSingleTap={() => setViewing(true)}
          onLongPress={openOptions}
          style={styles.mediaContainer}
        >
          <PhotoCarousel urls={photos} onIndexChange={setPhotoIndex} />

          {/* PR CHALLENGE FLOATING BADGE */}
          {isChallenge && (
            <View style={styles.challengeFloatingStamp}>
              <Trophy size={13} color="#FAFAFA" />
              <Text style={styles.challengeFloatingText}>{String(stampObj?.metric ?? "PR challenge")}</Text>
            </View>
          )}

          {/* GYM AD PROMO PILL */}
          {isAd && stampObj?.promoCode != null && (
            <View style={styles.adFloatingPill}>
              <Tag size={12} color="#FAFAFA" />
              <Text style={styles.adPromoText}>Code: {String(stampObj.promoCode)}</Text>
            </View>
          )}

          {/* VENUE PILL */}
          {facTag && !isAd && (
            <TouchableOpacity
              onPress={() => onPressFacilityCTA?.(String(facTag.id ?? ""))}
              style={styles.venueFloatingPill}
            >
              <MapPin size={12} color="#FAFAFA" />
              <Text style={styles.venueFloatingName}>@{facTag.name}</Text>
              <View style={styles.venuePillCta}>
                <Text style={styles.venuePillCtaText}>
                  {facTag.actionCTA} • ₱{facTag.price}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        </DoubleTapLike>
      )}

      {isChallenge && (
        <ChallengeBanner
          title={String(stampObj?.title ?? "PR Challenge")}
          meta={challengeMeta}
          joined={isChallengeJoined}
          onToggle={() => onToggleChallenge(challengeId)}
        />
      )}

      {isAd && facTag?.id != null && (
        <AdBanner name={String(facTag.name ?? "Venue")} onOpen={() => onPressFacilityCTA?.(String(facTag.id))} />
      )}

      {/* 5. ACTION & INTERACTION BAR */}
      <View style={styles.postFooter}>
        <PostActions
          liked={isLiked}
          onLike={() => onToggleLike(post.id)}
          onComments={() => onOpenComments?.(post.id)}
          onShare={sharePost}
        />

        {likes > 0 && (
          <Text
            onPress={() => setLikersOpen(true)}
            accessibilityRole="button"
            style={[styles.likesCountText, { color: colors.textPrimary }]}
          >
            {likes.toLocaleString()} {likes === 1 ? "like" : "likes"}
          </Text>
        )}
        {!isStatus && (
          <Text style={[styles.captionBody, { color: colors.textPrimary }]}>
            <Text style={[styles.captionAuthor, { color: colors.textPrimary }]}>{post.author_name} </Text>
            <MentionText text={post.content ?? ""} />
          </Text>
        )}
        <TouchableOpacity onPress={() => onOpenComments?.(post.id)} style={styles.commentTeaserRow}>
          <Text style={[styles.commentTeaserText, { color: colors.textMuted }]}>
            {commentCount === 0
              ? "Add a comment"
              : commentCount === 1
                ? "View 1 comment"
                : `View all ${commentCount} comments`}
          </Text>
        </TouchableOpacity>
      </View>
      <ActionMenu actions={menu} onClose={() => setMenu(null)} />
      <PhotoViewer uri={viewing ? (photos[photoIndex] ?? null) : null} onClose={() => setViewing(false)} />
      <PeopleListModal list={likersOpen ? "likers" : null} id={post.id} onClose={() => setLikersOpen(false)} />
      {isOwn && (
        <EditCaptionModal
          postId={post.id}
          caption={post.content ?? ""}
          visible={postMenu.editing}
          onClose={postMenu.closeEditor}
        />
      )}
    </View>
  );
}
