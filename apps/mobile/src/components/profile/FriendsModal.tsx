import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import { ArrowLeft, Users } from "../../theme/icons";
import { countLabel, type Friend, type FriendRequest } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { Modal } from "../common/Modal";
import { Avatar } from "../common/Avatar";
import { friendAction, loadFriendRequests, loadFriends } from "../../services/profileService";
import { SATIN_INK, satin } from "../../theme/brand";
import { Refreshable } from "../common/Refreshable";

interface FriendsModalProps {
  userId: string | null;
  name: string;
  /** My own profile: requests waiting for me show as a second tab. */
  own?: boolean;
  onClose: () => void;
  onOpenPerson: (person: { id: string; name: string; avatar_url: string | null }) => void;
}

type Row = { kind: "friend"; person: Friend } | { kind: "request"; person: FriendRequest };

/** Someone's friends, and on my own profile, the friend requests waiting for me. */
export function FriendsModal({ userId, name, own = false, onClose, onOpenPerson }: FriendsModalProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeStore();
  const [tab, setTab] = useState<"friends" | "requests">("friends");
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    const [f, r] = await Promise.all([loadFriends(userId), own ? loadFriendRequests() : null]);
    if (f.ok) setFriends(f.data);
    else setError(f.message);
    if (r?.ok) setRequests(r.data);
  }, [userId, own]);

  useEffect(() => {
    if (!userId) return;
    setTab("friends");
    setFriends(null);
    setError(null);
    void load();
  }, [userId, load]);

  const answer = async (person: FriendRequest, accept: boolean) => {
    const result = await friendAction(person.id, accept ? "confirm" : "delete");
    if (!result.ok) return setError(result.message);
    setRequests((current) => current.filter((r) => r.id !== person.id));
    if (accept) void load();
  };

  const rows: Row[] =
    tab === "friends"
      ? (friends ?? []).map((person) => ({ kind: "friend", person }))
      : requests.map((person) => ({ kind: "request", person }));
  const tabButton = (id: "friends" | "requests", label: string) => (
    <TouchableOpacity
      onPress={() => setTab(id)}
      style={[styles.tab, tab === id && { backgroundColor: colors.textPrimary }]}
      accessibilityRole="tab"
      accessibilityState={{ selected: tab === id }}
    >
      <Text style={[styles.tabText, { color: tab === id ? colors.bgScreen : colors.textPrimary }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={!!userId} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: colors.bgScreen, paddingTop: insets.top + 6 }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
            <ArrowLeft size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{own ? "Friends" : `${name}'s friends`}</Text>
        </View>
        {own && (
          <View style={styles.tabs}>
            {tabButton("friends", friends ? countLabel(friends.length, "friend") : "Friends")}
            {tabButton("requests", requests.length ? `Requests (${requests.length})` : "Requests")}
          </View>
        )}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {friends === null && !error ? (
          <Text style={[styles.empty, { color: colors.textMuted }]}>Loading…</Text>
        ) : rows.length === 0 ? (
          <View style={styles.emptyBox}>
            <Users size={32} color={colors.textMuted} />
            <Text style={[styles.empty, { color: colors.textMuted }]}>
              {tab === "requests"
                ? "No friend requests right now."
                : own
                  ? "No friends yet. Find people with Search and tap Add friend."
                  : "No friends to show."}
            </Text>
          </View>
        ) : (
          <Refreshable onRefresh={load}>
            <FlashList
              data={rows}
              keyExtractor={(row) => `${row.kind}:${row.person.id}`}
              renderItem={({ item }) => (
                <View style={[styles.row, { borderBottomColor: colors.borderColor }]}>
                  <TouchableOpacity
                    onPress={() => onOpenPerson(item.person)}
                    style={styles.person}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${item.person.name}'s profile`}
                  >
                    <Avatar uri={item.person.avatar_url} name={item.person.name} size={48} />
                    <View style={styles.meta}>
                      <Text style={[styles.name, { color: colors.textPrimary }]}>{item.person.name}</Text>
                      <Text style={[styles.sub, { color: colors.textMuted }]}>
                        {item.kind === "request"
                          ? item.person.mutual_count
                            ? countLabel(item.person.mutual_count, "mutual friend")
                            : item.person.username
                              ? `@${item.person.username}`
                              : ""
                          : item.person.mutual
                            ? "Your friend too"
                            : item.person.username
                              ? `@${item.person.username}`
                              : ""}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  {item.kind === "request" && (
                    <View style={styles.actions}>
                      <TouchableOpacity
                        onPress={() => void answer(item.person, true)}
                        style={[styles.small, satin]}
                        accessibilityRole="button"
                      >
                        <Text style={styles.smallSolid}>Confirm</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => void answer(item.person, false)}
                        style={[styles.small, { backgroundColor: colors.bgCardSecondary }]}
                        accessibilityRole="button"
                      >
                        <Text style={[styles.smallText, { color: colors.textPrimary }]}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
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
  tabs: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  tab: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  tabText: { fontSize: 14, fontWeight: "600" },
  error: { color: "#F87171", fontSize: 13, paddingHorizontal: 16 },
  emptyBox: { alignItems: "center", gap: 10, padding: 32 },
  empty: { fontSize: 14, lineHeight: 20, textAlign: "center" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  person: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  meta: { flex: 1 },
  name: { fontSize: 15, fontWeight: "600" },
  sub: { fontSize: 13, marginTop: 2 },
  actions: { flexDirection: "row", gap: 6 },
  small: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  smallSolid: { color: SATIN_INK, fontSize: 13, fontWeight: "600" },
  smallText: { fontSize: 13, fontWeight: "600" },
});
