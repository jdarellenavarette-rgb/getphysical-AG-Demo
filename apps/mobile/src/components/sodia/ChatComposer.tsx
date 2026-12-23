import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Pressable, StyleSheet } from "react-native";
import { Modal } from "../common/Modal";
import { Send, Paperclip, Camera, Image as ImageIcon, FileText, X, Pencil, Check } from "../../theme/icons";
import { fileSizeLabel } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK } from "../../theme/brand";
import {
  pickDocument,
  pickFromCamera,
  pickFromLibrary,
  type PickResult,
  type PickedFile,
} from "../../services/chatAttachmentService";
import { chatStyles } from "./DMChatView.styles";
import { ReplyBar } from "./ChatReplyParts";

interface ChatComposerProps {
  placeholder: string;
  /** Chats with a business are text only. */
  allowAttachments: boolean;
  bottomPadding: number;
  onSendText: (text: string) => Promise<boolean>;
  onSendAttachment: (file: PickedFile, caption: string) => Promise<boolean>;
  onError: (message: string) => void;
  /** The message being edited: its text fills the box, and sending saves the change. */
  editing?: { id: string; text: string } | null;
  onSaveEdit?: (text: string) => Promise<boolean>;
  onCancelEdit?: () => void;
  /** The message being replied to, shown above the box. */
  replying?: { name: string; text: string } | null;
  onCancelReply?: () => void;
  /** Called as you type, to show "typing…" to the other person. */
  onTyping?: () => void;
}

/** The message box: text, links, and a photo, video or file with an optional caption. */
export function ChatComposer({
  placeholder,
  allowAttachments,
  bottomPadding,
  onSendText,
  onSendAttachment,
  onError,
  editing,
  onSaveEdit,
  onCancelEdit,
  replying,
  onCancelReply,
  onTyping,
}: ChatComposerProps) {
  const { colors } = useThemeStore();
  const [text, setText] = useState("");
  const [file, setFile] = useState<PickedFile | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const editingId = editing?.id;
  const editingText = editing?.text;
  useEffect(() => {
    if (editingId === undefined) return;
    setFile(null);
    setText(editingText ?? "");
  }, [editingId, editingText]);

  const pick = async (picker: () => Promise<PickResult>) => {
    setMenuOpen(false);
    const result = await picker();
    if (!result.ok) onError(result.message);
    else if (result.file) setFile(result.file);
  };

  const send = () => {
    if (editing && onSaveEdit) {
      const edited = text.trim();
      setText("");
      void onSaveEdit(edited).then((saved) => {
        if (!saved) setText((current) => current || edited);
      });
      return;
    }
    const caption = text.trim();
    if (!file && !caption) return;
    const sending = file;
    setText("");
    setFile(null);
    // Not sent: what was written and attached comes back, so nothing is lost.
    void (sending ? onSendAttachment(sending, caption) : onSendText(caption)).then((sent) => {
      if (sent) return;
      setText((current) => current || caption);
      if (sending) setFile((current) => current ?? sending);
    });
  };

  return (
    <View>
      {replying && !editing && (
        <ReplyBar name={replying.name} text={replying.text} onCancel={() => onCancelReply?.()} />
      )}
      {editing && (
        <View style={[styles.preview, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
          <Pencil size={18} color={colors.accent} />
          <View style={styles.previewMeta}>
            <Text style={[styles.previewName, { color: colors.textPrimary }]}>Editing message</Text>
            <Text style={[styles.previewSize, { color: colors.textMuted }]} numberOfLines={1}>
              {editing.text || "Add a caption"}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              setText("");
              onCancelEdit?.();
            }}
            accessibilityRole="button"
            accessibilityLabel="Cancel editing"
          >
            <X size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      )}
      {file && (
        <View style={[styles.preview, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
          {file.kind === "FILE" ? (
            <FileText size={20} color={colors.textPrimary} />
          ) : (
            <ImageIcon size={20} color={colors.textPrimary} />
          )}
          <View style={styles.previewMeta}>
            <Text style={[styles.previewName, { color: colors.textPrimary }]} numberOfLines={1}>
              {file.kind === "PHOTO" ? "Photo" : file.kind === "VIDEO" ? "Video" : file.name}
            </Text>
            <Text style={[styles.previewSize, { color: colors.textMuted }]}>
              {fileSizeLabel(file.size) || "Ready to send"}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setFile(null)}
            accessibilityRole="button"
            accessibilityLabel="Remove attachment"
          >
            <X size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      )}
      <View
        style={[
          chatStyles.inputContainer,
          { backgroundColor: colors.bgHeader, borderTopColor: colors.borderColor, paddingBottom: bottomPadding },
        ]}
      >
        {allowAttachments && !editing && (
          <TouchableOpacity
            onPress={() => setMenuOpen(true)}
            style={styles.attach}
            accessibilityRole="button"
            accessibilityLabel="Attach a photo, video or file"
          >
            <Paperclip size={20} color={colors.textMuted} />
          </TouchableOpacity>
        )}
        <TextInput
          style={[chatStyles.chatInput, { backgroundColor: colors.bgInput, color: colors.textPrimary }]}
          placeholder={file ? "Add a caption" : placeholder}
          placeholderTextColor={colors.textMuted}
          value={text}
          onChangeText={(value) => {
            setText(value);
            if (value) onTyping?.();
          }}
          onSubmitEditing={send}
          returnKeyType="send"
          accessibilityLabel="Message"
        />
        <TouchableOpacity
          onPress={send}
          style={chatStyles.sendBtn}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          accessibilityRole="button"
          accessibilityLabel={editing ? "Save edit" : "Send message"}
        >
          {editing ? <Check size={18} color={SATIN_INK} /> : <Send size={18} color={SATIN_INK} />}
        </TouchableOpacity>
      </View>

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)} accessibilityLabel="Close">
          <View style={[styles.menu, { backgroundColor: colors.bgCard }]}>
            {(
              [
                { label: "Camera", Icon: Camera, picker: pickFromCamera },
                { label: "Photo or video", Icon: ImageIcon, picker: pickFromLibrary },
                { label: "File", Icon: FileText, picker: pickDocument },
              ] as const
            ).map(({ label, Icon, picker }) => (
              <TouchableOpacity
                key={label}
                onPress={() => void pick(picker)}
                style={styles.option}
                accessibilityRole="button"
              >
                <Icon size={22} color={colors.textPrimary} strokeWidth={1.75} />
                <Text style={[styles.optionText, { color: colors.textPrimary }]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  attach: { width: 36, height: 40, alignItems: "center", justifyContent: "center" },
  preview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 12,
    marginBottom: 6,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  previewMeta: { flex: 1 },
  previewName: { fontSize: 13, fontWeight: "600" },
  previewSize: { fontSize: 11, marginTop: 1 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  menu: { borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingVertical: 12, paddingBottom: 28 },
  option: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 24, paddingVertical: 14 },
  optionText: { fontSize: 15, fontWeight: "600" },
});
