import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { MoreVertical } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { useSafetyActions } from "../../hooks/useSafetyActions";
import { ActionMenu, type MenuAction } from "../safety/ActionMenu";
import type { DMThread } from "./InboxView";

/** In a direct chat's header: report or block the other person. */
export function ChatSafetyButton({ thread }: { thread: DMThread }) {
  const { colors } = useThemeStore();
  const safety = useSafetyActions("chat");
  const [menu, setMenu] = useState<MenuAction[] | null>(null);
  const other = thread.otherUserId;
  if (thread.type !== "direct" || !other) return null;
  return (
    <>
      <TouchableOpacity
        onPress={() =>
          setMenu(safety.actionsFor("USER", other, { id: other, name: thread.name, avatar: thread.avatar }))
        }
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel={`Report or block ${thread.name}`}
      >
        <MoreVertical size={20} color={colors.textMuted} />
      </TouchableOpacity>
      <ActionMenu actions={menu} onClose={() => setMenu(null)} />
    </>
  );
}

/** In place of the message box, once I have blocked the other person. */
export function BlockedBar({ thread, bottomPadding }: { thread: DMThread; bottomPadding: number }) {
  const { colors } = useThemeStore();
  const safety = useSafetyActions("chat");
  const other = thread.otherUserId;
  if (!other) return null;
  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: colors.bgHeader, borderTopColor: colors.borderColor, paddingBottom: bottomPadding },
      ]}
    >
      <Text style={[styles.text, { color: colors.textMuted }]}>
        You blocked {thread.name}. Neither of you can send messages here.
      </Text>
      <TouchableOpacity
        onPress={() => safety.unblock({ id: other, name: thread.name })}
        style={[styles.unblock, { borderColor: colors.borderColor }]}
        accessibilityRole="button"
      >
        <Text style={[styles.unblockText, { color: colors.textPrimary }]}>Unblock</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  bar: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  text: { flex: 1, fontSize: 13, lineHeight: 18 },
  unblock: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  unblockText: { fontSize: 13, fontWeight: "600" },
});
