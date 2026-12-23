import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Linking } from "react-native";
import { Link2, MapPin } from "../../theme/icons";
import { countLabel, displayLink, type ProfileSummary } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { PeopleListModal } from "./PeopleListModal";

interface ProfileDetailsProps {
  summary: Pick<ProfileSummary, "bio" | "city" | "website_url" | "sports"> &
    Partial<Pick<ProfileSummary, "id" | "friends" | "followers" | "following" | "mutual_friends">>;
  /** The friends count opens the friends list. */
  onOpenFriends?: () => void;
}

/** Bio, city, website, sports, and the friends and follower counts, as on a profile. */
export function ProfileDetails({ summary, onOpenFriends }: ProfileDetailsProps) {
  const { colors } = useThemeStore();
  // Followers and following open as lists, as on Meta's profiles.
  const [list, setList] = useState<"followers" | "following" | null>(null);
  const counts = [
    summary.friends != null ? { label: countLabel(summary.friends, "friend"), onPress: onOpenFriends } : null,
    summary.followers != null
      ? {
          label: countLabel(summary.followers, "follower"),
          onPress: summary.id ? () => setList("followers") : undefined,
        }
      : null,
    summary.following != null
      ? {
          label: `${summary.following.toLocaleString("en-PH")} following`,
          onPress: summary.id ? () => setList("following") : undefined,
        }
      : null,
  ].filter((c): c is { label: string; onPress: (() => void) | undefined } => c !== null);

  return (
    <View style={styles.wrap}>
      {counts.length > 0 && (
        <View style={styles.counts}>
          {counts.map((c) => (
            <TouchableOpacity key={c.label} onPress={c.onPress} disabled={!c.onPress} accessibilityRole="button">
              <Text style={[styles.count, { color: colors.textPrimary }]}>{c.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      {summary.mutual_friends ? (
        <Text style={[styles.muted, { color: colors.textMuted }]}>
          {countLabel(summary.mutual_friends, "mutual friend")}
        </Text>
      ) : null}
      {summary.bio ? <Text style={[styles.bio, { color: colors.textPrimary }]}>{summary.bio}</Text> : null}
      {summary.city ? (
        <View style={styles.line}>
          <MapPin size={15} color={colors.textMuted} />
          <Text style={[styles.lineText, { color: colors.textPrimary }]}>Lives in {summary.city}</Text>
        </View>
      ) : null}
      {summary.website_url ? (
        <TouchableOpacity
          onPress={() => summary.website_url && void Linking.openURL(summary.website_url)}
          style={styles.line}
          accessibilityRole="link"
        >
          <Link2 size={15} color={colors.textMuted} />
          <Text style={[styles.lineText, { color: colors.accent }]}>{displayLink(summary.website_url)}</Text>
        </TouchableOpacity>
      ) : null}
      {summary.sports?.length ? (
        <View style={styles.sports}>
          {summary.sports.map((sport) => (
            <View key={sport} style={[styles.sport, { backgroundColor: colors.bgCardSecondary }]}>
              <Text style={[styles.sportText, { color: colors.textPrimary }]}>{sport}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {summary.id ? <PeopleListModal list={list} id={summary.id} onClose={() => setList(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  counts: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  count: { fontSize: 14, fontWeight: "600" },
  muted: { fontSize: 13 },
  bio: { fontSize: 14, lineHeight: 20 },
  line: { flexDirection: "row", alignItems: "center", gap: 8 },
  lineText: { fontSize: 14 },
  sports: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  sport: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  sportText: { fontSize: 12, fontWeight: "600" },
});
