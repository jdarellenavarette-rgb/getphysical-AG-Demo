import React, { useState, useEffect, useMemo } from "react";
import { View, Text, TouchableOpacity, Image, KeyboardAvoidingView, Platform } from "react-native";
import { Modal } from "../common/Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, MapPin, Trash2, MoreHorizontal } from "lucide-react-native";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useCrmMessagingStore } from "../../store/crmMessagingStore";
import type { StoryItem } from "../../lib/stories";
import { isStoryUp, useStoriesStore } from "../../store/storiesStore";
import { showAlert } from "../../lib/alerts";
import { formatTimeAgo } from "../../services/messagingService";
import { useSwipeDownAnywhere } from "../../hooks/useDismissGestures";
import { StoryReplyBar } from "./StoryReplyBar";
import { styles } from "./StoryViewerModal.styles";
import { ActionMenu, type MenuAction } from "../safety/ActionMenu";
import { ReportSheetHost } from "../safety/ReportSheet";
import { useSafetyActions } from "../../hooks/useSafetyActions";
import { useReportStore } from "../../store/reportStore";

interface StoryViewerModalProps {
  visible: boolean;
  /** Story to open on; defaults to the first one. */
  initialStoryId: string | null;
  onClose: () => void;
  onTapLocationTag?: (facilityId: string) => void;
}

const STORY_SECONDS = 5;
const TICK_MS = 100;

export function StoryViewerModal({ visible, initialStoryId, onClose, onTapLocationTag }: StoryViewerModalProps) {
  const insets = useSafeAreaInsets();
  const { profile } = useEcosystemStore();
  const allStories = useStoriesStore((state) => state.stories);
  const deleteStory = useStoriesStore((state) => state.deleteStory);
  const { openDirectThread, sendMessage } = useCrmMessagingStore();
  const [activeStoryIdx, setActiveStoryIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [sentNote, setSentNote] = useState<string | null>(null);
  // Swipe down anywhere to leave, as in every stories viewer.
  const swipeDown = useSwipeDownAnywhere(() => onClose());
  const safety = useSafetyActions("story");
  const [menu, setMenu] = useState<MenuAction[] | null>(null);
  const reporting = useReportStore((state) => state.request?.scope === "story");
  // The story waits while a reply is typed, or a report is being made.
  const paused = isTyping || !!menu || reporting;

  // The tapped person's stories still up, oldest first, as in every stories viewer.
  const stories = useMemo<StoryItem[]>(() => {
    const opened = allStories.find((story) => story.id === initialStoryId) ?? allStories[0];
    if (!opened) return [];
    return allStories
      .filter((story) => story.userId === opened.userId && isStoryUp(story))
      .map((story) => ({
        id: story.id,
        shortName: story.name.split(" ")[0] ?? story.name,
        name: story.name,
        authorId: story.userId === profile.id ? undefined : story.userId,
        avatar: story.avatar,
        mediaUrl: story.mediaUrl,
        caption: story.caption,
        createdAt: story.createdAt,
      }));
  }, [allStories, initialStoryId, profile.id]);

  const current = stories[activeStoryIdx] ?? stories[0];
  const isOwn = !!current && !current.authorId;

  // Each open starts on the story that was tapped.
  useEffect(() => {
    if (!visible) return;
    const start = stories.findIndex((s) => s.id === initialStoryId);
    setActiveStoryIdx(start >= 0 ? start : 0);
    setProgress(0);
    setSentNote(null);
    // Only when the viewer opens; later edits to the list must not jump the story.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialStoryId]);

  // Advance the bar; paused while the viewer is typing a reply.
  useEffect(() => {
    if (!visible || paused) return;
    const timer = setInterval(
      () => setProgress((prev) => Math.min(100, prev + (100 * TICK_MS) / (STORY_SECONDS * 1000))),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [visible, paused, activeStoryIdx]);

  useEffect(() => {
    if (!visible || progress < 100) return;
    if (activeStoryIdx < stories.length - 1) {
      setActiveStoryIdx(activeStoryIdx + 1);
      setProgress(0);
    } else {
      onClose();
    }
  }, [visible, progress, activeStoryIdx, stories.length, onClose]);

  /** Replies and reactions are real direct messages to the story's author. */
  const sendToAuthor = (text: string) => {
    if (!current?.authorId) return;
    const name = current.name;
    void openDirectThread({ userId: current.authorId, name, avatar: current.avatar }).then(async (thread) => {
      const sent = thread ? await sendMessage(thread.id, text) : false;
      setSentNote(sent ? `Sent to ${name}` : (useCrmMessagingStore.getState().lastError ?? "Not sent. Please retry."));
    });
  };

  const handleNext = () => {
    if (activeStoryIdx < stories.length - 1) {
      setActiveStoryIdx((i) => i + 1);
      setProgress(0);
      setSentNote(null);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (activeStoryIdx > 0) {
      setActiveStoryIdx((i) => i - 1);
      setProgress(0);
    }
  };

  if (!current) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        {...swipeDown}
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Image source={{ uri: current.mediaUrl }} style={styles.bgMedia} resizeMode="cover" />
        <View style={styles.darkGradientOverlay} />

        {/* TAP ZONES */}
        <TouchableOpacity onPress={handlePrev} style={styles.leftTapZone} />
        <TouchableOpacity onPress={handleNext} style={styles.rightTapZone} />

        {/* SEGMENTED PROGRESS BARS */}
        <View style={[styles.progressRow, { paddingTop: insets.top + 6 }]}>
          {stories.map((s, i) => (
            <View key={s.id} style={styles.segmentTrack}>
              <View
                style={[
                  styles.segmentFill,
                  { width: i < activeStoryIdx ? "100%" : i === activeStoryIdx ? `${progress}%` : "0%" },
                ]}
              />
            </View>
          ))}
        </View>

        {/* STORY HEADER (USER INFO & CLOSE) */}
        <View style={styles.topBar}>
          <View style={styles.authorRow}>
            <Text style={styles.handleText}>{isOwn ? "Your story" : current.name}</Text>
            <Text style={styles.timeAgo}>{formatTimeAgo(current.createdAt)}</Text>
          </View>
          {isOwn && !current.id.startsWith("local_") && (
            <TouchableOpacity
              onPress={() =>
                showAlert("Delete this story?", "It is removed for everyone.", [
                  { text: "Keep it", style: "cancel" },
                  {
                    text: "Delete",
                    style: "destructive",
                    onPress: () => {
                      if (stories.length <= 1) onClose();
                      void deleteStory(current.id);
                    },
                  },
                ])
              }
              style={styles.topIconBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Delete story"
            >
              <Trash2 size={18} color="#FFFFFF" />
            </TouchableOpacity>
          )}
          {current.authorId && !current.id.startsWith("local_") && (
            <TouchableOpacity
              onPress={() => {
                const author = current.authorId;
                if (author)
                  setMenu(
                    safety.actionsFor(
                      "STORY",
                      current.id,
                      { id: author, name: current.name, avatar: current.avatar },
                      onClose,
                    ),
                  );
              }}
              style={styles.topIconBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Story options"
            >
              <MoreHorizontal size={20} color="#FFFFFF" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={onClose}
            style={styles.topIconBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Close story"
          >
            <X size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* CAPTION & LOCATION PILL */}
        <View style={styles.storyContentZone}>
          {current.locationTag ? (
            <TouchableOpacity
              onPress={() => current.locationTag && onTapLocationTag?.(current.locationTag.id)}
              style={styles.locationPill}
              accessibilityRole="button"
            >
              <MapPin size={11} color="#10B981" />
              <Text style={styles.locationText}>{current.locationTag.name}</Text>
            </TouchableOpacity>
          ) : null}
          {current.caption ? <Text style={styles.captionText}>{current.caption}</Text> : null}
        </View>

        {/* REPLY BAR (not shown on your own story) */}
        {!isOwn && (
          <StoryReplyBar
            name={current.name}
            bottomInset={insets.bottom}
            sentNote={sentNote}
            onSend={sendToAuthor}
            onTypingChange={setIsTyping}
          />
        )}
        <ActionMenu actions={menu} onClose={() => setMenu(null)} />
        <ReportSheetHost scope="story" />
      </KeyboardAvoidingView>
    </Modal>
  );
}
