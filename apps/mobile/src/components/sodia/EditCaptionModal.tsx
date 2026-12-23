import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SODIA_FIELD_LIMITS } from "sodia-core";
import { Modal } from "../common/Modal";
import { useThemeStore } from "../../theme/theme";
import { useFeedStore } from "../../store/feedStore";
import { haptics } from "../../lib/haptics";

/** Changes the caption of your own post, as "Edit" does on Meta's apps. */
export function EditCaptionModal({
  postId,
  caption,
  visible,
  onClose,
}: {
  postId: string;
  caption: string;
  visible: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeStore();
  const editPost = useFeedStore((state) => state.editPost);
  const [text, setText] = useState(caption);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const limit = SODIA_FIELD_LIMITS.POST_CAPTION_MAX_CHARS;
  const trimmed = text.trim();
  const canSave = !saving && trimmed.length > 0 && trimmed !== caption.trim();

  useEffect(() => {
    if (!visible) return;
    setText(caption);
    setError(null);
  }, [visible, caption]);

  const save = async () => {
    setSaving(true);
    setError(null);
    const ok = await editPost(postId, trimmed);
    setSaving(false);
    if (!ok) {
      setError(useFeedStore.getState().lastError ?? "Your changes weren't saved. Please retry.");
      return;
    }
    haptics.success();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: colors.bgScreen, paddingTop: insets.top + 6 }]}>
        <View style={[styles.bar, { borderBottomColor: colors.borderColor }]}>
          <TouchableOpacity onPress={onClose} style={styles.side} accessibilityRole="button">
            <Text style={[styles.cancel, { color: colors.textPrimary }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Edit caption</Text>
          <TouchableOpacity
            onPress={() => void save()}
            disabled={!canSave}
            style={[styles.side, styles.right]}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave, busy: saving }}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <Text style={[styles.done, { color: canSave ? colors.accent : colors.textMuted }]}>Done</Text>
            )}
          </TouchableOpacity>
        </View>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          autoFocus
          maxLength={limit}
          style={[styles.input, { color: colors.textPrimary }]}
          placeholder="Write a caption…"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Caption"
        />
        <Text style={[styles.count, { color: colors.textMuted }]}>
          {text.length}/{limit}
        </Text>
        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  side: { minWidth: 64, minHeight: 44, justifyContent: "center" },
  right: { alignItems: "flex-end" },
  cancel: { fontSize: 15 },
  title: { fontSize: 16, fontWeight: "700" },
  done: { fontSize: 15, fontWeight: "700" },
  input: { fontSize: 16, lineHeight: 22, padding: 16, minHeight: 160, textAlignVertical: "top" },
  count: { fontSize: 12, textAlign: "right", paddingHorizontal: 16 },
  error: { color: "#F87171", fontSize: 13, paddingHorizontal: 16, marginTop: 8 },
});
