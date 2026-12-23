import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import type { SodiaPostRow } from "sodia-core";
import { ArrowLeft, EyeOff } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { Modal } from "./Modal";
import { Avatar } from "./Avatar";
import { useFeedStore } from "../../store/feedStore";
import { loadPost } from "../../services/feedService";

/** The posts you hid from your feed on this device, each with Unhide. */
export function HiddenPostsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeStore();
  const hiddenPostIds = useFeedStore((state) => state.hiddenPostIds);
  const unhidePost = useFeedStore((state) => state.unhidePost);
  const [posts, setPosts] = useState<SodiaPostRow[] | null>(null);
  const ids = Object.keys(hiddenPostIds);

  useEffect(() => {
    if (!visible) return;
    setPosts(null);
    void Promise.all(Object.keys(useFeedStore.getState().hiddenPostIds).map(loadPost)).then((results) =>
      setPosts(results.flatMap((r) => (r.ok && r.data ? [r.data] : []))),
    );
  }, [visible]);

  // Unhidden posts leave the list at once; deleted ones were never shown.
  const shown = (posts ?? []).filter((post) => ids.includes(post.id));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: colors.bgScreen, paddingTop: insets.top + 6 }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
            <ArrowLeft size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Hidden posts</Text>
        </View>
        {posts === null ? (
          <Text style={[styles.note, { color: colors.textMuted }]}>Loading…</Text>
        ) : shown.length === 0 ? (
          <View style={styles.empty}>
            <EyeOff size={32} color={colors.textMuted} />
            <Text style={[styles.note, { color: colors.textMuted }]}>
              No hidden posts. Posts you hide from your feed show up here.
            </Text>
          </View>
        ) : (
          <FlashList
            data={shown}
            keyExtractor={(post) => post.id}
            renderItem={({ item }) => (
              <View style={[styles.row, { borderBottomColor: colors.borderColor }]}>
                <Avatar uri={item.author_avatar} name={item.author_name} size={40} />
                <View style={styles.meta}>
                  <Text style={[styles.name, { color: colors.textPrimary }]}>{item.author_name}</Text>
                  <Text style={[styles.sub, { color: colors.textMuted }]} numberOfLines={2}>
                    {item.content || "Photo"}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => unhidePost(item.id)}
                  style={[styles.unhide, { borderColor: colors.borderColor }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Unhide ${item.author_name}'s post`}
                >
                  <Text style={[styles.unhideText, { color: colors.textPrimary }]}>Unhide</Text>
                </TouchableOpacity>
              </View>
            )}
          />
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
  note: { fontSize: 14, textAlign: "center", padding: 24, lineHeight: 20 },
  empty: { alignItems: "center", paddingTop: 24 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderBottomWidth: 1 },
  meta: { flex: 1 },
  name: { fontSize: 15, fontWeight: "600" },
  sub: { fontSize: 13, marginTop: 2, lineHeight: 18 },
  unhide: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  unhideText: { fontSize: 13, fontWeight: "600" },
});
