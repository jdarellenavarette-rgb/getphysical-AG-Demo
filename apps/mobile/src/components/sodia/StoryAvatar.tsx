import React from "react";
import { StyleSheet, View } from "react-native";
import { brandGradient } from "../../theme/brand";
import { useThemeStore } from "../../theme/theme";
import { METAL_ACTIVE } from "../../theme/savedTheme";
import { isStoryUp, useStoriesStore } from "../../store/storiesStore";
import { Avatar } from "../common/Avatar";
import { FlowingRing } from "../prism/FlowingRing";

/**
 * A person's photo with a ring only while they have a story up: coral-pink in Classic, flowing
 * chrome in Prism, pearl in Pearl. Without a story it is the plain photo.
 */
export function StoryAvatar({
  userId,
  uri,
  name,
  size,
}: {
  userId: string | null | undefined;
  uri: string | null | undefined;
  name: string | null | undefined;
  size: number;
}) {
  const { colors } = useThemeStore();
  const hasStory = useStoriesStore((s) => !!userId && s.stories.some((st) => st.userId === userId && isStoryUp(st)));
  if (!hasStory) return <Avatar uri={uri} name={name} size={size} />;
  const outer = size + 6;
  const ring = { width: outer, height: outer, borderRadius: outer / 2 };
  return (
    <View style={[styles.ring, ring, !METAL_ACTIVE && brandGradient]}>
      {METAL_ACTIVE ? <FlowingRing size={outer} style={StyleSheet.absoluteFill} /> : null}
      <Avatar uri={uri} name={name} size={size} style={{ borderWidth: 2, borderColor: colors.bgCard }} />
    </View>
  );
}

const styles = StyleSheet.create({ ring: { alignItems: "center", justifyContent: "center", margin: -3 } });
