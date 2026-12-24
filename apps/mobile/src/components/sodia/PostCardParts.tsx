import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Heart, MessageCircle, Send, Play } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK, satin } from "../../theme/brand";
import { PlayableVideoView } from "./PlayableVideoView";
import { styles } from "./SodiaPostCard.styles";

const HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 };

type Stamp = Record<string, string | number | boolean> | null;

/** A video post. Shows only what the post itself records: no stand-in video, audio or view count. */
export function ReelBody({ stamp, mediaUrl, active }: { stamp: Stamp; mediaUrl: string | null; active?: boolean }) {
  const videoUrl = typeof stamp?.videoUrl === "string" ? stamp.videoUrl : mediaUrl;
  const details = [
    stamp?.audioTrack != null ? String(stamp.audioTrack) : null,
    stamp?.viewsCount != null && String(stamp.viewsCount) !== "0" ? `${String(stamp.viewsCount)} views` : null,
  ].filter((part): part is string => part !== null);
  return (
    <View style={[styles.mediaContainer, styles.reelMediaContainer]}>
      {videoUrl ? (
        <PlayableVideoView
          videoUrl={videoUrl}
          posterUrl={mediaUrl && mediaUrl !== videoUrl ? mediaUrl : undefined}
          autoPlay={false}
          active={active}
        />
      ) : null}
      <View style={styles.reelBadge}>
        <Play size={11} color="#FFF" fill="#FFF" />
        <Text style={styles.reelBadgeText}>REEL{stamp?.duration != null ? ` • ${String(stamp.duration)}` : ""}</Text>
      </View>
      {details.length > 0 && (
        <View style={styles.reelAudioTicker}>
          <Text style={styles.reelAudioText}>{details.join(" • ")}</Text>
        </View>
      )}
    </View>
  );
}

interface ChallengeBannerProps {
  title: string;
  meta: string;
  joined: boolean;
  onToggle: () => void;
}

/** The join button under a PR challenge post. */
export function ChallengeBanner({ title, meta, joined, onToggle }: ChallengeBannerProps) {
  const { colors } = useThemeStore();
  return (
    <View
      style={[styles.challengeBanner, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.challengeBannerTitle, { color: colors.textPrimary }]}>🏆 {title}</Text>
        <Text style={[styles.challengeBannerMeta, { color: colors.textMuted }]}>{meta}</Text>
      </View>
      <TouchableOpacity
        onPress={onToggle}
        style={[styles.challengeJoinBtn, joined ? { borderWidth: 1, borderColor: colors.borderColor } : satin]}
        accessibilityRole="button"
        accessibilityState={{ selected: joined }}
      >
        <Text style={[styles.challengeJoinBtnText, { color: joined ? colors.textMuted : SATIN_INK }]}>
          {joined ? "Joined ✓" : "Join Challenge"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

/** The venue link under a business's sponsored post. */
export function AdBanner({ name, onOpen }: { name: string; onOpen: () => void }) {
  const { colors } = useThemeStore();
  return (
    <View style={[styles.adCtaBanner, { backgroundColor: colors.bgCardSecondary, borderTopColor: colors.borderColor }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.adCtaTitle, { color: colors.textPrimary }]}>{name}</Text>
        <Text style={[styles.adCtaSub, { color: colors.textMuted }]}>Sponsored</Text>
      </View>
      <TouchableOpacity onPress={onOpen} style={[styles.adClaimBtn, satin]}>
        <Text style={[styles.adClaimBtnText, { color: SATIN_INK }]}>See Venue</Text>
      </TouchableOpacity>
    </View>
  );
}

interface PostActionsProps {
  liked: boolean;
  onLike: () => void;
  onComments: () => void;
  onShare: () => void;
}

/** Like, comment and share. */
export function PostActions({ liked, onLike, onComments, onShare }: PostActionsProps) {
  const { colors } = useThemeStore();
  return (
    <View style={styles.interactionRow}>
      <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
        <TouchableOpacity
          onPress={onLike}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={liked ? "Unlike" : "Like"}
        >
          <Heart size={22} color={liked ? colors.accent : colors.textPrimary} fill={liked ? colors.accent : "none"} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onComments}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel="Comments"
        >
          <MessageCircle size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onShare} hitSlop={HIT_SLOP} accessibilityRole="button" accessibilityLabel="Share">
          <Send size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
