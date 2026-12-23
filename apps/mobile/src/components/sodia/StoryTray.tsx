import React, { useEffect, useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Plus } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK, brandGradient } from "../../theme/brand";
import { OWN_STORY_ID } from "../../lib/stories";
import { isStoryUp, useStoriesStore } from "../../store/storiesStore";
import { useStorySocial } from "../../store/storySocialStore";
import { Avatar } from "../common/Avatar";
import { styles } from "./SodiaFeed.styles";
import { METAL_ACTIVE } from "../../theme/savedTheme";
import { FlowingRing } from "../prism/FlowingRing";
import { useMyFriends } from "../../hooks/useMyFriends";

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
 * The stories row: you first, then people with stories you haven't seen (newest first, a ring in the
 * theme's colours), then those you have (grey ring), then the rest of your friends (no ring; a tap
 * opens their profile), and muted people last, faded. Photos only get a ring when there is a story.
 */
export function StoryTray({
  me,
  onOpenStory,
  onOpenCamera,
  onOpenPerson,
}: {
  me: { id: string; name: string; avatar: string | null };
  onOpenStory: (storyId: string) => void;
  onOpenCamera: () => void;
  /** A friend with no story up: opens their profile. */
  onOpenPerson: (userId: string, name: string, avatar: string | null) => void;
}) {
  const friends = useMyFriends(me.id);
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
    // Friends with nothing up still sit in the row, after the stories, A to Z.
    for (const friend of [...friends].sort((a, b) => a.name.localeCompare(b.name))) {
      if (friend.id === me.id || people.has(friend.id)) continue;
      people.set(friend.id, {
        id: friend.id,
        name: friend.name.split(" ")[0] ?? friend.name,
        image: friend.avatar_url,
        isMe: false,
        hasStory: false,
        seen: false,
        muted: false,
        latest: "",
      });
    }
    const rank = (b: Bubble) => (b.muted ? 3 : !b.hasStory ? 2 : b.seen ? 1 : 0);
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
  }, [up, viewed, muted, me.id, me.avatar, friends]);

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
            onPress={() =>
              st.isMe && !st.hasStory
                ? onOpenCamera()
                : st.hasStory
                  ? onOpenStory(st.id)
                  : onOpenPerson(st.id, st.name, st.image)
            }
            style={[styles.storyItem, st.muted && { opacity: 0.45 }]}
            accessibilityRole="button"
            accessibilityLabel={
              st.isMe
                ? "Your story"
                : st.hasStory
                  ? `${st.name}'s story${st.seen ? ", seen" : ""}${st.muted ? ", muted" : ""}`
                  : `${st.name}'s profile`
            }
          >
            <View
              style={[
                styles.storyRing,
                st.hasStory && !st.seen && [styles.storyRingActive, !METAL_ACTIVE && brandGradient],
                st.hasStory && st.seen && { borderWidth: 2, borderColor: colors.borderLight, padding: 2 },
              ]}
            >
              {METAL_ACTIVE && st.hasStory && !st.seen ? (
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
                  <Plus size={11} color={SATIN_INK} strokeWidth={3.5} />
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
