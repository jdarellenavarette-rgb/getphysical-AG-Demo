import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Lock } from "lucide-react-native";
import type { PersonResult } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { useFeedStore } from "../../store/feedStore";
import { Avatar } from "./Avatar";

interface PersonRowProps {
  person: PersonResult;
  onOpen: (person: PersonResult) => void;
}

/** A person found by search: opens their profile; Follow follows them, or asks to if their profile is private. */
export function PersonRow({ person, onOpen }: PersonRowProps) {
  const { colors } = useThemeStore();
  const override = useFeedStore((state) => state.followedUserIds[person.id]);
  const toggleFollow = useFeedStore((state) => state.toggleFollow);
  const following = override ?? person.follow_status !== "NONE";
  const label = !following
    ? "Follow"
    : person.follow_status === "ACCEPTED" || !person.is_private
      ? "Following"
      : "Requested";

  return (
    <TouchableOpacity
      onPress={() => onOpen(person)}
      style={styles.row}
      accessibilityRole="button"
      accessibilityLabel={`${person.name}${person.username ? `, @${person.username}` : ""}`}
    >
      <Avatar uri={person.avatar_url} name={person.name} size={44} />
      <View style={styles.body}>
        <View style={styles.nameLine}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
            {person.name}
          </Text>
          {person.is_private && <Lock size={12} color={colors.textMuted} />}
        </View>
        {person.username ? (
          <Text style={[styles.username, { color: colors.textMuted }]} numberOfLines={1}>
            @{person.username}
          </Text>
        ) : null}
      </View>
      <TouchableOpacity
        onPress={() => toggleFollow(person.id)}
        style={[
          styles.follow,
          following ? { backgroundColor: colors.bgCardSecondary } : { backgroundColor: colors.accentSolid },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${label} ${person.name}`}
      >
        <Text style={[styles.followText, { color: following ? colors.textPrimary : "#FFFFFF" }]}>{label}</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  body: { flex: 1 },
  nameLine: { flexDirection: "row", alignItems: "center", gap: 5 },
  name: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  username: { fontSize: 12, marginTop: 1 },
  follow: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, minWidth: 92, alignItems: "center" },
  followText: { fontSize: 12, fontWeight: "700" },
});
