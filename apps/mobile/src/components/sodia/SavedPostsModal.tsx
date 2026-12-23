import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import type { SodiaPostRow } from "sodia-core";
import { ArrowLeft, Bookmark } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { Modal } from "../common/Modal";
import { Refreshable } from "../common/Refreshable";
import { Avatar } from "../common/Avatar";
import { useSavedStore } from "../../store/savedStore";
import { loadSavedPosts } from "../../services/savedService";
import { PostModal } from "./PostModal";

/** Your saved posts, newest save first: tap one to open it, as in Meta's Saved. */
export function SavedPostsModal({
  visible,
  onClose,
  onOpenComments,
}: {
  visible: boolean;
  onClose: () => void;
  onOpenComments: (postId: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeStore();
  const ids = useSavedStore((state) => state.ids);
  const [posts, setPosts] = useState<SodiaPostRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    await useSavedStore.getState().load();
    const result = await loadSavedPosts(useSavedStore.getState().ids);
    if (result.ok) {
      setPosts(result.data);
      setError(null);
    } else setError(result.message);
  }, []);

  useEffect(() => {
    if (!visible) return;
    setPosts(null);
    void load();
  }, [visible, load]);

  // A post unsaved from inside leaves the list at once.
  const shown = (posts ?? []).filter((post) => ids.includes(post.id));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: colors.bgScreen, paddingTop: insets.top + 6 }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
            <ArrowLeft size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Saved</Text>
        </View>
        {error ? (
          <TouchableOpacity onPress={() => void load()} accessibilityRole="button">
            <Text style={[styles.note, { color: colors.textMuted }]}>{error} Tap to retry.</Text>
          </TouchableOpacity>
        ) : posts === null ? (
          <Text style={[styles.note, { color: colors.textMuted }]}>Loading…</Text>
        ) : shown.length === 0 ? (
          <View style={styles.empty}>
            <Bookmark size={32} color={colors.textMuted} />
            <Text style={[styles.note, { color: colors.textMuted }]}>
              Nothing saved yet. Tap ⋯ on a post and choose Save post to keep it here.
            </Text>
          </View>
        ) : (
          <Refreshable onRefresh={load}>
            <FlashList
              data={shown}
              keyExtractor={(post) => post.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => setOpenId(item.id)}
                  style={[styles.row, { borderBottomColor: colors.borderColor }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${item.author_name}'s post`}
                >
                  <Avatar uri={item.author_avatar} name={item.author_name} size={40} />
                  <View style={styles.meta}>
                    <Text style={[styles.name, { color: colors.textPrimary }]}>{item.author_name}</Text>
                    <Text style={[styles.sub, { color: colors.textMuted }]} numberOfLines={2}>
                      {item.content || "Photo"}
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
            />
          </Refreshable>
        )}
      </View>
      <PostModal
        postId={openId}
        onClose={() => setOpenId(null)}
        onOpenComments={(id) => {
          setOpenId(null);
          onOpenComments(id);
        }}
      />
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
});
