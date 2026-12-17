import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Check, Plus } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { useBusinessPage } from "../../hooks/useBusinessPage";
import { useRequireAccount } from "../../hooks/useRequireAccount";
import { formatTimeAgo } from "../../services/messagingService";
import { haptics } from "../../lib/haptics";

/**
 * Who the business is and what it has posted lately, with a Follow button that
 * brings its posts into the member's feed. Members get the posts without
 * following. Nothing shows while it loads or if it can't be read: the rest of
 * the sheet does not depend on it.
 */
export function VenueProfileSection({ facilityId, visible }: { facilityId: string; visible: boolean }) {
  const { colors } = useThemeStore();
  const { state, retry, toggleFollow } = useBusinessPage(facilityId, visible);
  const requireAccount = useRequireAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (state.status === "loading") return null;
  if (state.status === "error") {
    return (
      <TouchableOpacity onPress={retry} style={styles.retry} accessibilityRole="button">
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          Couldn't load this business's news. Tap to retry.
        </Text>
      </TouchableOpacity>
    );
  }

  const { profile, posts } = state.page;
  const following = profile.is_following;

  const press = async () => {
    if (busy || !requireAccount("follow businesses")) return;
    haptics.tap();
    setBusy(true);
    setError(null);
    setError(await toggleFollow(!following));
    setBusy(false);
  };

  return (
    <View style={styles.section}>
      <View style={styles.row}>
        <Text style={[styles.meta, { color: colors.textSecondary, flex: 1 }]}>
          {profile.followers} follower{profile.followers === 1 ? "" : "s"}
          {profile.is_member ? " · You're a member, so its news reaches you" : ""}
        </Text>
        <TouchableOpacity
          onPress={() => void press()}
          disabled={busy}
          style={[
            styles.followBtn,
            following
              ? { borderColor: colors.borderColor }
              : { backgroundColor: colors.accent, borderColor: colors.accent },
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            following ? `Following ${profile.name}. Tap to stop following.` : `Follow ${profile.name}`
          }
          accessibilityState={{ disabled: busy, busy, selected: following }}
        >
          {busy ? (
            <ActivityIndicator color={following ? colors.textPrimary : "#FFFFFF"} />
          ) : (
            <>
              {following ? <Check size={14} color={colors.textPrimary} /> : <Plus size={14} color="#FFFFFF" />}
              <Text style={[styles.followText, { color: following ? colors.textPrimary : "#FFFFFF" }]}>
                {following ? "Following" : "Follow"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      {profile.about ? <Text style={[styles.about, { color: colors.textPrimary }]}>{profile.about}</Text> : null}
      {posts.length > 0 ? (
        <View style={styles.posts}>
          <Text style={[styles.header, { color: colors.textMuted }]}>LATEST NEWS</Text>
          {posts.map((post) => (
            <View key={post.id} style={[styles.post, { borderColor: colors.borderColor }]}>
              <Text style={[styles.postBody, { color: colors.textPrimary }]} numberOfLines={4}>
                {post.body}
              </Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>{formatTimeAgo(post.publish_at)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 18 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  meta: { fontSize: 12, lineHeight: 17 },
  retry: { minHeight: 44, justifyContent: "center", marginBottom: 12 },
  followBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    minWidth: 110,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  followText: { fontSize: 13, fontWeight: "800" },
  about: { fontSize: 13, lineHeight: 19, marginTop: 12 },
  posts: { marginTop: 14, gap: 8 },
  header: { fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  post: { borderTopWidth: 1, paddingTop: 8 },
  postBody: { fontSize: 13, lineHeight: 19 },
  error: { color: "#F87171", fontSize: 12, lineHeight: 17, marginTop: 6 },
});
