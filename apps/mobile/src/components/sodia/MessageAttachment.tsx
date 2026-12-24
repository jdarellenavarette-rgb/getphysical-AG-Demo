import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, Image, Linking, ActivityIndicator, StyleSheet } from "react-native";
import { Modal } from "../common/Modal";
import { FileText, X } from "../../theme/icons";
import { fileSizeLabel, type MessageAttachment as Attachment } from "sodia-core";
import { attachmentUrl } from "../../services/chatAttachmentService";
import { PlayableVideoView } from "./PlayableVideoView";
import { useThemeStore } from "../../theme/theme";
import { useMediaRatio } from "../../hooks/useMediaRatio";

/** A photo, video or file inside a chat bubble. A message still sending shows the phone's own copy. */
export function MessageAttachment({
  attachment,
  sending,
  light,
}: {
  attachment: Attachment;
  sending: boolean;
  light: boolean;
}) {
  const { colors } = useThemeStore();
  const [url, setUrl] = useState<string | null>(sending ? attachment.path : null);
  const [failed, setFailed] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);

  useEffect(() => {
    if (sending) {
      setUrl(attachment.path);
      return;
    }
    let active = true;
    void attachmentUrl(attachment.path).then((next) => {
      if (!active) return;
      setUrl(next);
      setFailed(next === null);
    });
    return () => {
      active = false;
    };
  }, [attachment.path, sending]);

  // A photo keeps its own shape, as in Instagram's chats: 240 wide, no taller than 4:5.
  const ratio = useMediaRatio(attachment.kind === "PHOTO" ? url : null);
  const textColor = light ? "#FFFFFF" : undefined;

  if (attachment.kind === "FILE" || failed) {
    return (
      <TouchableOpacity
        onPress={() => url && !sending && void Linking.openURL(url)}
        disabled={!url || sending}
        style={styles.file}
        accessibilityRole="button"
        accessibilityLabel={`Open ${attachment.name}`}
      >
        <FileText size={26} color={textColor ?? colors.accent} />
        <View style={styles.fileMeta}>
          <Text style={[styles.fileName, { color: textColor ?? colors.textPrimary }]} numberOfLines={2}>
            {attachment.name}
          </Text>
          <Text style={[styles.fileSize, { color: textColor ? "rgba(255,255,255,0.75)" : colors.textMuted }]}>
            {failed ? "No longer available" : sending ? "Uploading…" : fileSizeLabel(attachment.size) || "Open"}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  if (!url) return <ActivityIndicator style={styles.media} />;

  if (attachment.kind === "VIDEO") {
    return <PlayableVideoView videoUrl={url} style={styles.media} />;
  }

  return (
    <>
      <TouchableOpacity
        onPress={() => setFullScreen(true)}
        accessibilityRole="imagebutton"
        accessibilityLabel="Open photo"
      >
        <Image
          source={{ uri: url }}
          style={[styles.media, { height: undefined, aspectRatio: ratio }]}
          resizeMode="cover"
        />
      </TouchableOpacity>
      <Modal visible={fullScreen} transparent animationType="fade" onRequestClose={() => setFullScreen(false)}>
        <View style={styles.viewer}>
          <TouchableOpacity
            onPress={() => setFullScreen(false)}
            style={styles.close}
            accessibilityRole="button"
            accessibilityLabel="Close photo"
          >
            <X size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Image source={{ uri: url }} style={styles.full} resizeMode="contain" />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  media: { width: 240, height: 240, borderRadius: 14, marginBottom: 6, backgroundColor: "rgba(0,0,0,0.15)" },
  file: { flexDirection: "row", alignItems: "center", gap: 10, minWidth: 200, marginBottom: 6 },
  fileMeta: { flexShrink: 1 },
  fileName: { fontSize: 13, fontWeight: "600" },
  fileSize: { fontSize: 11, marginTop: 2 },
  viewer: { flex: 1, backgroundColor: "#000000", justifyContent: "center" },
  close: { position: "absolute", top: 50, right: 20, zIndex: 2, padding: 8 },
  full: { width: "100%", height: "80%" },
});
