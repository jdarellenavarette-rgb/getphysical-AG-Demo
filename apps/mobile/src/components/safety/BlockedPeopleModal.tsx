import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Modal } from "../common/Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import { ArrowLeft, ShieldCheck } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { useBlockStore } from "../../store/blockStore";
import { Avatar } from "../common/Avatar";
import { showAlert } from "../../lib/alerts";

/** The people I have blocked, each with Unblock. */
export function BlockedPeopleModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeStore();
  const { blocked, loaded, load, unblock } = useBlockStore();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) void load().then(setError);
  }, [visible, load]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: colors.bgScreen, paddingTop: insets.top + 8 }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
            <ArrowLeft size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Blocked people</Text>
        </View>
        {error && blocked.length === 0 ? (
          <View style={styles.empty}>
            <Text style={[styles.body, { color: colors.textMuted }]}>{error}</Text>
            <TouchableOpacity onPress={() => void load().then(setError)} accessibilityRole="button">
              <Text style={[styles.link, { color: colors.accent }]}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : loaded && blocked.length === 0 ? (
          <View style={styles.empty}>
            <ShieldCheck size={36} color={colors.textMuted} />
            <Text style={[styles.body, { color: colors.textMuted }]}>
              You haven't blocked anyone. To block someone, open their profile or a chat with them and tap ⋯.
            </Text>
          </View>
        ) : (
          <FlashList
            data={blocked}
            keyExtractor={(person) => person.id}
            renderItem={({ item }) => (
              <View style={[styles.row, { borderBottomColor: colors.borderColor }]}>
                <Avatar uri={item.avatar} name={item.name} size={40} />
                <View style={styles.meta}>
                  <Text style={[styles.name, { color: colors.textPrimary }]}>{item.name}</Text>
                  {item.username ? (
                    <Text style={[styles.username, { color: colors.textMuted }]}>@{item.username}</Text>
                  ) : null}
                </View>
                <TouchableOpacity
                  onPress={() => void unblock(item.id).then((failed) => failed && showAlert("Still blocked", failed))}
                  style={[styles.unblock, { borderColor: colors.borderColor }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Unblock ${item.name}`}
                >
                  <Text style={[styles.unblockText, { color: colors.textPrimary }]}>Unblock</Text>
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
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingBottom: 8 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "700" },
  empty: { alignItems: "center", gap: 12, padding: 32 },
  body: { fontSize: 14, lineHeight: 20, textAlign: "center" },
  link: { fontSize: 14, fontWeight: "700" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  meta: { flex: 1 },
  name: { fontSize: 15, fontWeight: "600" },
  username: { fontSize: 12, marginTop: 2 },
  unblock: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  unblockText: { fontSize: 13, fontWeight: "600" },
});
