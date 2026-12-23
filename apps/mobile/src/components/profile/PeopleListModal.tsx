import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import { ArrowLeft, Users } from "../../theme/icons";
import type { ListedPerson } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { Modal } from "../common/Modal";
import { Avatar } from "../common/Avatar";
import { Refreshable } from "../common/Refreshable";
import { loadPeopleList, type PeopleList } from "../../services/profileService";
import { usePersonSheet } from "../../store/personSheetStore";
import { athleteProfileFromPost } from "../../lib/athleteProfile";

const TITLES: Record<PeopleList, string> = { likers: "Likes", followers: "Followers", following: "Following" };
const EMPTY: Record<PeopleList, string> = {
  likers: "No likes yet.",
  followers: "No followers to show.",
  following: "Not following anyone yet.",
};

/** Who liked a post, or someone's followers or following: tap a person to open their profile. */
export function PeopleListModal({
  list,
  id,
  onClose,
}: {
  /** Which list; null keeps the screen closed. */
  list: PeopleList | null;
  /** The post (for likes) or the person (for followers and following). */
  id: string;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeStore();
  const showPerson = usePersonSheet((state) => state.show);
  const [people, setPeople] = useState<ListedPerson[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!list) return;
    const result = await loadPeopleList(list, id);
    if (result.ok) {
      setPeople(result.data);
      setError(null);
    } else setError(result.message);
  }, [list, id]);

  useEffect(() => {
    setPeople(null);
    setError(null);
    void load();
  }, [load]);

  const open = (person: ListedPerson) => {
    onClose();
    showPerson(athleteProfileFromPost(person.id, person.name, person.avatar_url));
  };

  return (
    <Modal visible={!!list} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: colors.bgScreen, paddingTop: insets.top + 6 }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
            <ArrowLeft size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{list ? TITLES[list] : ""}</Text>
        </View>
        {error ? (
          <TouchableOpacity onPress={() => void load()} accessibilityRole="button">
            <Text style={[styles.note, { color: colors.textMuted }]}>{error} Tap to retry.</Text>
          </TouchableOpacity>
        ) : people === null ? (
          <Text style={[styles.note, { color: colors.textMuted }]}>Loading…</Text>
        ) : people.length === 0 ? (
          <View style={styles.empty}>
            <Users size={32} color={colors.textMuted} />
            <Text style={[styles.note, { color: colors.textMuted }]}>{list ? EMPTY[list] : ""}</Text>
          </View>
        ) : (
          <Refreshable onRefresh={load}>
            <FlashList
              data={people}
              keyExtractor={(person) => person.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => open(item)}
                  style={[styles.row, { borderBottomColor: colors.borderColor }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${item.name}'s profile`}
                >
                  <Avatar uri={item.avatar_url} name={item.name} size={46} />
                  <View style={styles.meta}>
                    <Text style={[styles.name, { color: colors.textPrimary }]}>{item.name}</Text>
                    {item.username ? (
                      <Text style={[styles.sub, { color: colors.textMuted }]}>@{item.username}</Text>
                    ) : null}
                  </View>
                  {item.i_follow ? (
                    <Text style={[styles.tag, { color: colors.textMuted, borderColor: colors.borderColor }]}>
                      Following
                    </Text>
                  ) : null}
                </TouchableOpacity>
              )}
            />
          </Refreshable>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingBottom: 6 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "700" },
  note: { fontSize: 14, textAlign: "center", padding: 24 },
  empty: { alignItems: "center", paddingTop: 24 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  meta: { flex: 1 },
  name: { fontSize: 15, fontWeight: "600" },
  sub: { fontSize: 13, marginTop: 2 },
  tag: { fontSize: 12, fontWeight: "600", borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
});
