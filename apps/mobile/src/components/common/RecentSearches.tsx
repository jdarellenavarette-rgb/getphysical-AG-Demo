import React, { useEffect } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import type { PersonResult } from "sodia-core";
import { Search, X } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { Avatar } from "./Avatar";
import { recentSearchId, useRecentSearches, type RecentSearch } from "../../store/recentSearchStore";

/** Before you type: who and what you opened from search lately, each removable, as on Instagram. */
export function RecentSearches({
  onOpenPerson,
  onOpenPlace,
}: {
  onOpenPerson: (person: PersonResult) => void;
  onOpenPlace: (placeId: string) => void;
}) {
  const { colors } = useThemeStore();
  const { items, load, remove, clear } = useRecentSearches();
  useEffect(() => {
    void load();
  }, [load]);

  if (items.length === 0) {
    return (
      <View style={styles.empty}>
        <Search size={32} color={colors.textMuted} />
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          Find people by name or @username, and gyms, studios, coaches and clubs by name or area.
        </Text>
      </View>
    );
  }
  const row = (item: RecentSearch) => {
    const name = item.kind === "person" ? item.person.name : item.name;
    const sub = item.kind === "person" ? (item.person.username ? `@${item.person.username}` : "") : "Place";
    return (
      <View style={styles.row}>
        <TouchableOpacity
          style={styles.open}
          onPress={() => (item.kind === "person" ? onOpenPerson(item.person) : onOpenPlace(item.id))}
          accessibilityRole="button"
          accessibilityLabel={`Open ${name}`}
        >
          {item.kind === "person" ? (
            <Avatar uri={item.person.avatar_url} name={name} size={44} />
          ) : item.image ? (
            <Image source={{ uri: item.image }} style={styles.place} />
          ) : (
            <View style={[styles.place, { backgroundColor: colors.bgCardSecondary }]} />
          )}
          <View style={styles.meta}>
            <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
              {name}
            </Text>
            {sub ? <Text style={[styles.sub, { color: colors.textMuted }]}>{sub}</Text> : null}
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => remove(item)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${name} from recent searches`}
        >
          <X size={16} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
    );
  };
  return (
    <View style={styles.list}>
      <View style={styles.head}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Recent</Text>
        <TouchableOpacity onPress={clear} accessibilityRole="button">
          <Text style={[styles.clear, { color: colors.accent }]}>Clear all</Text>
        </TouchableOpacity>
      </View>
      <FlashList
        data={items}
        keyExtractor={recentSearchId}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => row(item)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 40 },
  emptyText: { fontSize: 13, textAlign: "center", lineHeight: 19 },
  list: { flex: 1 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, paddingBottom: 6 },
  title: { fontSize: 16, fontWeight: "700" },
  clear: { fontSize: 14, fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  open: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  place: { width: 44, height: 44, borderRadius: 10 },
  meta: { flex: 1 },
  name: { fontSize: 14, fontWeight: "600" },
  sub: { fontSize: 12, marginTop: 1 },
});
