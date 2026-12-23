import React, { useEffect, useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Plus } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { brandGradient } from "../../theme/brand";
import { OWN_STORY_ID } from "../../lib/stories";
import { isStoryUp, useStoriesStore } from "../../store/storiesStore";
import { useStorySocial } from "../../store/storySocialStore";
import { Avatar } from "../common/Avatar";
import { styles } from "./SodiaFeed.styles";
import { PRISM_ACTIVE } from "../../theme/savedTheme";
import { FlowingRing } from "../prism/FlowingRing";

interface Bubble {
  id: string;
  name: string;
  image: string | null;
  isMe: boolean;
  hasStory: boolean;
  /** Every story of theirs already seen: a grey ring, after the unseen ones. */
  seen: boolean;
  muted: boolean;
  latest: string;
}

/**
 * The stories row, as on Instagram: you first, then people with stories you haven't seen (newest
 * first, coloured ring), then those you have (grey ring), and muted people last, faded.
 */
export function StoryTray({
  me,
  onOpenStory,
  onOpenCamera,
}: {
  me: { id: string; name: string; avatar: string | null };
  onOpenStory: (storyId: string) => void;
  onOpenCamera: () => void;
}) {
  const { colors } = useThemeStore();
  const all = useStoriesStore((state) => state.stories);
  const { viewed, muted, load } = useStorySocial();
  const up = useMemo(() => all.filter((story) => isStoryUp(story)), [all]);
  const ids = up.map((story) => story.id).join(",");
  useEffect(() => {
    if (ids) void load(ids.split(","));
  }, [ids, load]);

  const bubbles = useMemo<Bubble[]>(() => {
    const mine = up.find((story) => story.userId === me.id);
    const people = new Map<string, Bubble>();
    for (const story of up) {
      if (story.userId === me.id) continue;
      const before = people.get(story.userId);
      const unseenId = viewed[story.id] ? undefined : story.id;
      people.set(story.userId, {
        // Open on their first story you haven't seen, as Instagram does.
        id: (before && !before.seen ? before.id : unseenId) ?? before?.id ?? story.id,
        name: story.name.split(" ")[0] ?? story.name,
        image: story.avatar,
        isMe: false,
        hasStory: true,
        seen: (before?.seen ?? true) && !unseenId,
        muted: !!muted[story.userId],
        latest: story.createdAt,
      });
    }
    const rank = (b: Bubble) => (b.muted ? 2 : b.seen ? 1 : 0);
    const others = [...people.values()].sort((a, b) => rank(a) - rank(b) || b.latest.localeCompare(a.latest));
    const own: Bubble = {
      id: mine?.id ?? OWN_STORY_ID,
      name: "Your Story",
      image: me.avatar,
      isMe: true,
      hasStory: !!mine,
      seen: false,
      muted: false,
      latest: "",
    };
    return [own, ...others];
  }, [up, viewed, muted, me.id, me.avatar]);

  return (
    <View style={[styles.storiesTray, { borderBottomColor: colors.borderColor }]}>
      <FlashList
        horizontal
        data={bubbles}
        keyExtractor={(bubble) => bubble.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.storiesContainer}
        ItemSeparatorComponent={() => <View style={{ width: 14 }} />}
        renderItem={({ item: st }) => (
          <TouchableOpacity
            onPress={() => (st.isMe && !st.hasStory ? onOpenCamera() : onOpenStory(st.id))}
            style={[styles.storyItem, st.muted && { opacity: 0.45 }]}
            accessibilityRole="button"
            accessibilityLabel={
              st.isMe ? "Your story" : `${st.name}'s story${st.seen ? ", seen" : ""}${st.muted ? ", muted" : ""}`
            }
          >
            <View
              style={[
                styles.storyRing,
                { borderColor: colors.borderColor },
                st.hasStory && !st.seen && [styles.storyRingActive, !PRISM_ACTIVE && brandGradient],
                st.hasStory && st.seen && { borderWidth: 2, borderColor: colors.borderLight, padding: 2 },
                st.isMe && !st.hasStory && { borderColor: colors.borderLight },
              ]}
            >
              {PRISM_ACTIVE && st.hasStory && !st.seen ? (
                <FlowingRing size={64} style={StyleSheet.absoluteFill} />
              ) : null}
              <Avatar
                uri={st.image}
                name={st.isMe ? me.name : st.name}
                size={58}
                style={[styles.storyAvatar, st.hasStory && { borderWidth: 2, borderColor: colors.bgScreen }]}
              />
              {st.isMe && (
                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation();
                    onOpenCamera();
                  }}
                  style={[styles.storyAddBadge, { borderColor: colors.bgScreen }]}
                  accessibilityRole="button"
                  accessibilityLabel="Add to your story"
                >
                  <Plus size={11} color="#FFFFFF" strokeWidth={3.5} />
                </TouchableOpacity>
              )}
            </View>
            <Text numberOfLines={1} style={[styles.storyLabel, { color: colors.textSecondary }]}>
              {st.name}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
