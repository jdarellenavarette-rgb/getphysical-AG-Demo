import React, { useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { FlashList, type FlashListProps } from "@shopify/flash-list";
import type { SodiaPostRow } from "sodia-core";
import { Copy, Play } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { PostModal } from "../sodia/PostModal";
import { CommentsBottomSheet } from "../sodia/CommentsBottomSheet";

type Stamp = { type?: string; videoUrl?: string } | null;

/** The photo a grid tile shows: the post's photo, or a video's cover picture if it has one. */
function coverOf(post: SodiaPostRow): string | null {
  const stamp = post.stamp as Stamp;
  if (stamp?.type !== "reel") return post.media_url;
  return stamp.videoUrl && post.media_url !== stamp.videoUrl ? post.media_url : null;
}

function PostTile({ post, onPress }: { post: SodiaPostRow; onPress: () => void }) {
  const { colors } = useThemeStore();
  const isVideo = (post.stamp as Stamp)?.type === "reel";
  const isAlbum = (post.media_urls?.length ?? 0) > 1;
  const cover = coverOf(post);
  const badge = isVideo || isAlbum;
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.tile, { backgroundColor: colors.bgCardSecondary }]}
      accessibilityRole="imagebutton"
      accessibilityLabel={`${isVideo ? "Video" : isAlbum ? "Album" : "Photo"}${post.content ? `: ${post.content}` : ""}`}
    >
      {cover ? <Image source={{ uri: cover }} style={styles.photo} resizeMode="cover" /> : null}
      {badge ? (
        <View style={styles.badge} pointerEvents="none">
          {isVideo ? <Play size={16} color="#FFFFFF" /> : <Copy size={16} color="#FFFFFF" />}
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

type ListProps = Partial<Omit<FlashListProps<SodiaPostRow>, "data" | "renderItem">>;

/**
 * A profile: its header, then (on the posts tab) an edge-to-edge grid of its photo and video posts,
 * three across at 4:5 with hairline gaps, as on Instagram, loading older ones on the way down; or the
 * other tab's content below. A tile opens the whole post, with its likes and comments.
 */
export function ProfileList({
  header,
  footer,
  posts,
  showGrid,
  loading,
  emptyText,
  onEndReached,
  ...scroll
}: ListProps & {
  header: React.ReactElement;
  footer?: React.ReactNode;
  posts: readonly SodiaPostRow[];
  showGrid: boolean;
  loading: boolean;
  emptyText: string;
}) {
  const { colors } = useThemeStore();
  const [open, setOpen] = useState<string | null>(null);
  const [comments, setComments] = useState<string | null>(null);
  const media = showGrid ? posts.filter((post) => post.media_url) : [];
  const gridFooter = loading ? (
    <ActivityIndicator style={styles.loading} color={colors.textMuted} />
  ) : media.length === 0 ? (
    <Text style={[styles.empty, { color: colors.textMuted }]}>{emptyText}</Text>
  ) : null;
  return (
    <>
      <FlashList
        {...scroll}
        data={media}
        numColumns={3}
        keyExtractor={(post) => post.id}
        renderItem={({ item }) => <PostTile post={item} onPress={() => setOpen(item.id)} />}
        ListHeaderComponent={header}
        ListFooterComponent={
          <View style={styles.footer}>{showGrid ? gridFooter : <View style={styles.pad}>{footer}</View>}</View>
        }
        onEndReached={showGrid ? onEndReached : undefined}
        onEndReachedThreshold={0.6}
      />
      <PostModal
        postId={open}
        onClose={() => setOpen(null)}
        onOpenComments={(id) => {
          setOpen(null);
          setComments(id);
        }}
      />
      <CommentsBottomSheet visible={!!comments} postId={comments} onClose={() => setComments(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, aspectRatio: 4 / 5, margin: StyleSheet.hairlineWidth },
  photo: { width: "100%", height: "100%" },
  badge: { position: "absolute", top: 8, right: 8 },
  loading: { paddingVertical: 28 },
  empty: { textAlign: "center", fontSize: 13, paddingVertical: 28, paddingHorizontal: 24 },
  footer: { paddingBottom: 110 },
  pad: { paddingHorizontal: 16 },
});
