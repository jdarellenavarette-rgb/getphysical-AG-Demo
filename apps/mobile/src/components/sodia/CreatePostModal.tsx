import React, { useState } from "react";
import {
  Animated,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Modal } from "../common/Modal";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useFeedStore } from "../../store/feedStore";
import { useThemeStore } from "../../theme/theme";
import { SODIA_FIELD_LIMITS } from "sodia-core";
import { PostMediaAttachmentBar } from "./PostMediaAttachmentBar";
import { Avatar } from "../common/Avatar";
import { formatClipDuration, usePostMedia } from "../../hooks/usePostMedia";
import { MediaPreview, StatusComposer, VenueTagPicker } from "./PostComposerParts";
import { haptics } from "../../lib/haptics";
import { SheetBackdrop, SheetGrabber } from "../common/SheetParts";
import { useSwipeDownToClose } from "../../hooks/useDismissGestures";
import { styles } from "./CreatePostModal.styles";

interface CreatePostModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenStoryCamera?: () => void;
  defaultMode?: "post" | "status";
}

const STATUS_MAX_CHARS = 200;

const BG_GRADIENTS = [
  { id: "carbon", color: "#18181B" },
  { id: "crimson", color: "#A8005F" },
  { id: "emerald", color: "#047857" },
  { id: "indigo", color: "#4338CA" },
];

export function CreatePostModal({ visible, onClose, onOpenStoryCamera, defaultMode = "post" }: CreatePostModalProps) {
  const { profile, facilities } = useEcosystemStore();
  const addPost = useFeedStore((state) => state.addPost);
  const { colors } = useThemeStore();
  const swipe = useSwipeDownToClose(() => handleClose());
  const [activeTab, setActiveTab] = useState<"post" | "status">(defaultMode);
  const [caption, setCaption] = useState("");
  const [selectedBgColor, setSelectedBgColor] = useState(BG_GRADIENTS[0]!.color);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null);
  const { media, morePhotos, takePhoto, recordVideo, pickFromLibrary, clear: clearMedia } = usePostMedia();

  const selectedFac = facilities.find((f) => f.id === selectedFacilityId);
  const limit = activeTab === "status" ? STATUS_MAX_CHARS : SODIA_FIELD_LIMITS.POST_CAPTION_MAX_CHARS;
  const remainingChars = limit - caption.length;
  const hasText = caption.trim().length > 0;
  // A status is text only; a post needs a caption or media.
  const canPublish = remainingChars >= 0 && (activeTab === "status" ? hasText : hasText || media !== null);

  const reset = () => {
    setCaption("");
    setSelectedFacilityId(null);
    setSelectedBgColor(BG_GRADIENTS[0]!.color);
    setActiveTab(defaultMode);
    clearMedia();
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handlePublish = () => {
    if (!canPublish) return;
    const text = caption.trim();
    if (activeTab === "status") {
      addPost(text, undefined, { type: "status", bgColor: selectedBgColor }, null);
    } else if (media?.kind === "video") {
      addPost(
        text,
        selectedFacilityId ?? undefined,
        {
          type: "reel",
          // Replaced by the uploaded video's address when the post is saved.
          videoUrl: media.uri,
          duration: formatClipDuration(media.durationSeconds),
          audioTrack: `Original Audio • ${profile.username}`,
          viewsCount: "0",
        },
        { uri: media.uri, kind: "video" },
      );
    } else {
      addPost(
        text,
        selectedFacilityId ?? undefined,
        undefined,
        media ? { uri: media.uri, kind: "photo" } : null,
        morePhotos,
      );
    }
    haptics.success();
    handleClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <SheetBackdrop onPress={handleClose} />
        <Animated.View
          style={[
            styles.container,
            { backgroundColor: colors.bgCard, borderColor: colors.borderColor },
            swipe.sheetStyle,
          ]}
        >
          <SheetGrabber panHandlers={swipe.panHandlers} />
          <View style={[styles.header, { borderBottomColor: colors.borderColor }]}>
            <TouchableOpacity onPress={handleClose} style={styles.cancelBtn} accessibilityRole="button">
              <Text style={[styles.cancelText, { color: colors.textMuted }]}>Cancel</Text>
            </TouchableOpacity>
            <View style={[styles.modeTabs, { backgroundColor: colors.bgInput }]}>
              <TouchableOpacity
                onPress={() => setActiveTab("post")}
                style={[styles.modeTab, activeTab === "post" && { backgroundColor: colors.bgCard }]}
              >
                <Text
                  style={[styles.modeTabText, { color: activeTab === "post" ? colors.textPrimary : colors.textMuted }]}
                >
                  Post
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveTab("status")}
                style={[styles.modeTab, activeTab === "status" && { backgroundColor: colors.bgCard }]}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    { color: activeTab === "status" ? colors.textPrimary : colors.textMuted },
                  ]}
                >
                  Status
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  handleClose();
                  onOpenStoryCamera?.();
                }}
                style={styles.modeTab}
              >
                <Text style={[styles.modeTabText, { color: colors.accent }]}>Story 📷</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              onPress={handlePublish}
              disabled={!canPublish}
              style={[styles.publishBtn, !canPublish && styles.publishBtnDisabled]}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canPublish }}
            >
              <Text style={styles.publishText}>Post</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.formContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.authorRow}>
              <Avatar uri={profile.avatar_url} name={profile.name} size={42} style={styles.avatar} />
              <View style={styles.authorMeta}>
                <Text style={[styles.authorName, { color: colors.textPrimary }]}>
                  {profile.first_name} {profile.last_name}
                </Text>
                <Text style={[styles.privacyPill, { color: colors.textMuted }]}>Public</Text>
              </View>
            </View>

            {activeTab === "post" && (
              <>
                <TextInput
                  style={[styles.captionInput, { color: colors.textPrimary }]}
                  placeholder="What did you do today?"
                  placeholderTextColor={colors.textMuted}
                  multiline
                  value={caption}
                  onChangeText={setCaption}
                  maxLength={SODIA_FIELD_LIMITS.POST_CAPTION_MAX_CHARS}
                />
                <Text style={[styles.charCount, { color: remainingChars < 20 ? "#F87171" : colors.textMuted }]}>
                  {remainingChars}
                </Text>
                {media && <MediaPreview media={media} onRemove={clearMedia} extra={morePhotos.length} />}
                <PostMediaAttachmentBar
                  onTakePhoto={() => void takePhoto()}
                  onRecordVideo={() => void recordVideo()}
                  onPickLibrary={() => void pickFromLibrary()}
                />
                <VenueTagPicker
                  facilities={facilities}
                  selected={selectedFac}
                  onSelect={setSelectedFacilityId}
                  onClear={() => setSelectedFacilityId(null)}
                />
              </>
            )}

            {activeTab === "status" && (
              <StatusComposer
                text={caption}
                onChangeText={setCaption}
                maxLength={STATUS_MAX_CHARS}
                colors={BG_GRADIENTS}
                selectedColor={selectedBgColor}
                onSelectColor={setSelectedBgColor}
              />
            )}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
