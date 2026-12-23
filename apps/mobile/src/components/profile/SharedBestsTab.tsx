import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import type { SodiaPostRow } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { loadUserBests } from "../../services/profilePostsService";
import { styles } from "./ProfileHub.styles";

type LiftStamp = { title?: string; primaryMetric?: string } | null;

/** Someone else's personal bests: the lifts they shared that beat their previous best. */
export function SharedBestsTab({ userId, name }: { userId: string; name: string }) {
  const { colors } = useThemeStore();
  const [bests, setBests] = useState<SodiaPostRow[] | null>(null);
  useEffect(() => {
    let live = true;
    setBests(null);
    void loadUserBests(userId).then((result) => live && setBests(result.ok ? result.data : []));
    return () => {
      live = false;
    };
  }, [userId]);

  if (bests === null) return <ActivityIndicator style={{ paddingVertical: 28 }} color={colors.textMuted} />;
  if (bests.length === 0) {
    return (
      <View style={styles.emptyLocker}>
        <Text style={[styles.emptyLockerText, { color: colors.textMuted }]}>
          {name} hasn't shared a personal best yet.
        </Text>
      </View>
    );
  }
  return (
    <View style={styles.trophyGrid}>
      {bests.map((post) => {
        const stamp = post.stamp as LiftStamp;
        return (
          <View
            key={post.id}
            style={[styles.stampCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
          >
            <Text style={[styles.stampType, { color: colors.accent }]}>{(stamp?.title ?? "Lift").toUpperCase()}</Text>
            <Text style={[styles.stampMetric, { color: colors.textPrimary }]}>{stamp?.primaryMetric ?? ""}</Text>
            <Text style={[styles.stampSub, { color: colors.textSecondary }]}>
              {post.created_at ? new Date(post.created_at).toLocaleDateString() : ""}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
