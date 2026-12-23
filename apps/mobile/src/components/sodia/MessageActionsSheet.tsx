import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, Pressable, StyleSheet } from "react-native";
import { Modal } from "../common/Modal";
import { Flag, Pencil, Reply, Trash2, Undo2 } from "../../theme/icons";
import { MESSAGE_REACTIONS, withinEditWindow, type CrmChatMessage } from "sodia-core";
import { useThemeStore } from "../../theme/theme";

interface MessageActionsSheetProps {
  message: CrmChatMessage | null;
  /** The message is mine. */
  isOwn: boolean;
  /** A chat between members: reactions, edits and unsending are allowed (chats with a business keep their records). */
  isMemberChat: boolean;
  myReaction: string | null;
  onClose: () => void;
  onReact: (emoji: string | null) => void;
  onEdit: () => void;
  /** Reply to this message (chats between members). */
  onReply?: () => void;
  onUnsend: () => void;
  onDeleteForMe: () => void;
  /** Someone else's message can be reported. */
  onReport?: () => void;
}

/** What a long press on a message offers: a reaction, and edit, unsend or delete. */
export function MessageActionsSheet({
  message,
  isOwn,
  isMemberChat,
  myReaction,
  onClose,
  onReact,
  onEdit,
  onReply,
  onUnsend,
  onDeleteForMe,
  onReport,
}: MessageActionsSheetProps) {
  const { colors } = useThemeStore();
  const [confirmUnsend, setConfirmUnsend] = useState(false);
  useEffect(() => setConfirmUnsend(false), [message?.id]);
  if (!message) return null;

  const live = isMemberChat && !message.unsent && !message.isCrmBroadcast;
  const canEdit = live && isOwn && withinEditWindow(message.createdAt);
  const canUnsend = live && isOwn;
  const act = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <View style={[styles.sheet, { backgroundColor: colors.bgCard }]}>
          {live && (
            <View style={styles.reactions} accessibilityRole="radiogroup" accessibilityLabel="React">
              {MESSAGE_REACTIONS.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  onPress={act(() => onReact(emoji === myReaction ? null : emoji))}
                  style={[styles.reaction, emoji === myReaction && { backgroundColor: colors.bgInput }]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: emoji === myReaction }}
                  accessibilityLabel={`React with ${emoji}`}
                >
                  <Text style={styles.emoji}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {confirmUnsend ? (
            <>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Unsend this message?</Text>
              <Text style={[styles.body, { color: colors.textMuted }]}>
                It's removed for everyone in this chat, with any photo, video or file. They'll see that a message was
                unsent.
              </Text>
              <Option label="Unsend for everyone" Icon={Undo2} danger onPress={act(onUnsend)} />
              <Option label="Cancel" onPress={() => setConfirmUnsend(false)} />
            </>
          ) : (
            <>
              {onReply && <Option label="Reply" Icon={Reply} onPress={act(onReply)} />}
              {canEdit && <Option label="Edit" Icon={Pencil} onPress={act(onEdit)} />}
              {canUnsend && <Option label="Unsend for everyone" Icon={Undo2} onPress={() => setConfirmUnsend(true)} />}
              {onReport && !isOwn && !message.unsent && (
                <Option label="Report" Icon={Flag} danger onPress={act(onReport)} />
              )}
              <Option label="Delete for me" Icon={Trash2} danger onPress={act(onDeleteForMe)} />
            </>
          )}
        </View>
      </Pressable>
    </Modal>
  );
}

function Option({
  label,
  Icon,
  danger,
  onPress,
}: {
  label: string;
  Icon?: typeof Pencil;
  danger?: boolean;
  onPress: () => void;
}) {
  const { colors } = useThemeStore();
  const color = danger ? "#F87171" : colors.textPrimary;
  return (
    <TouchableOpacity onPress={onPress} style={styles.option} accessibilityRole="button">
      {Icon ? <Icon size={20} color={color} /> : null}
      <Text style={[styles.optionText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, paddingBottom: 32 },
  reactions: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  reaction: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  emoji: { fontSize: 26 },
  title: { fontSize: 16, fontWeight: "700", paddingHorizontal: 8, marginTop: 4 },
  body: { fontSize: 13, lineHeight: 19, paddingHorizontal: 8, marginTop: 6, marginBottom: 6 },
  option: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 8, paddingVertical: 14 },
  optionText: { fontSize: 15, fontWeight: "600" },
});
