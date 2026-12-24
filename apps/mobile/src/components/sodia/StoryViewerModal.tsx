import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Image, KeyboardAvoidingView, Platform } from "react-native";
import { Modal } from "../common/Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MapPin } from "../../theme/icons";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useCrmMessagingStore } from "../../store/crmMessagingStore";
import { useStorySwipes } from "../../hooks/useDismissGestures";
import { useStoryPeople } from "../../hooks/useStoryPeople";
import { StoryReplyBar } from "./StoryReplyBar";
import { StoryHeader } from "./StoryHeader";
import { StoryOwnBar } from "./StoryOwnBar";
import { StoryCommentsSheet, StoryViewersSheet } from "./StorySheets";
import { MentionText } from "./MentionText";
import { useStoryMenu } from "../../hooks/useStoryMenu";
import { useStorySocial } from "../../store/storySocialStore";
import { usePersonSheet } from "../../store/personSheetStore";
import { athleteProfileFromPost } from "../../lib/athleteProfile";
import { loadStoryViewers } from "../../services/storySocialService";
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
  const { openDirectThread, sendMessage } = useCrmMessagingStore();
  const [activeStoryIdx, setActiveStoryIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [sentNote, setSentNote] = useState<string | null>(null);
  const safety = useSafetyActions("story");
  const [menu, setMenu] = useState<MenuAction[] | null>(null);
  const reporting = useReportStore((state) => state.request?.scope === "story");
  // The story waits while a reply is typed, or a report is being made.
  const [held, setHeld] = useState(false);
  const [sheet, setSheet] = useState<"comments" | "viewers" | null>(null);
  const [viewCount, setViewCount] = useState<number | null>(null);
  const paused = isTyping || !!menu || reporting || held || !!sheet;
  const social = useStorySocial();
  const showPerson = usePersonSheet((state) => state.show);
  const menuFor = useStoryMenu(safety, onClose);

  const { stories, openedId, jumpPerson } = useStoryPeople(visible, initialStoryId, profile.id);
  const current = stories[activeStoryIdx] ?? stories[0];
  const isOwn = !!current && !current.authorId;

  // Each open (and each new person) starts on the story that was tapped, or their first.
  useEffect(() => {
    if (!visible) return;
    const start = stories.findIndex((s) => s.id === openedId);
    setActiveStoryIdx(start >= 0 ? start : 0);
    setProgress(0);
    setSentNote(null);
    // Only when the viewer opens or moves to another person; later edits must not jump the story.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, openedId]);

  // Seeing someone's story counts as a view (once); on your own, how many have seen it.
  const currentId = current?.id;
  useEffect(() => {
    if (!visible || !current || current.id.startsWith("local_")) return;
    if (current.authorId) social.markViewed(current.id);
    else {
      setViewCount(null);
      void loadStoryViewers(current.id).then((r) => r.ok && setViewCount(r.data.length));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, currentId]);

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
    } else if (!jumpPerson(1)) onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, progress, activeStoryIdx, stories.length, onClose]);

  /** Replies and reactions are real direct messages to the story's author, saying which story. */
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
    } else if (!jumpPerson(1)) onClose();
  };

  const handlePrev = () => {
    if (activeStoryIdx > 0) {
      setActiveStoryIdx((i) => i - 1);
      setProgress(0);
    } else jumpPerson(-1);
  };
  // Swipe down to leave, left or right for the next or previous person; hold to pause.
  const swipes = useStorySwipes({
    onDown: onClose,
    onLeft: () => jumpPerson(1) || onClose(),
    onRight: () => jumpPerson(-1),
  });
  const hold = { onLongPress: () => setHeld(true), onPressOut: () => setHeld(false), delayLongPress: 200 };

  if (!current) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView {...swipes} style={styles.overlay} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {/* The whole photo, over a blurred copy of itself filling the screen, as on Instagram. */}
        <Image source={{ uri: current.mediaUrl }} style={styles.bgMedia} resizeMode="cover" blurRadius={40} />
        <Image source={{ uri: current.mediaUrl }} style={styles.bgMedia} resizeMode="contain" />
        <View style={styles.darkGradientOverlay} />

        {/* TAP ZONES */}
        <TouchableOpacity
          onPress={handlePrev}
          {...hold}
          activeOpacity={1}
          style={styles.leftTapZone}
          accessibilityLabel="Previous story"
        />
        <TouchableOpacity
          onPress={handleNext}
          {...hold}
          activeOpacity={1}
          style={styles.rightTapZone}
          accessibilityLabel="Next story"
        />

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

        <StoryHeader
          story={current}
          isOwn={isOwn}
          onOpenPerson={() => {
            if (!current.authorId) return;
            onClose();
            showPerson(athleteProfileFromPost(current.authorId, current.name, current.avatar || null));
          }}
          onMore={
            current.id.startsWith("local_") ? undefined : () => setMenu(menuFor(current, isOwn, stories.length <= 1))
          }
          onClose={onClose}
        />

        {current.caption && current.captionStyle === "CENTER" ? (
          <View style={styles.centerTextZone} pointerEvents="box-none">
            <MentionText text={current.caption} style={styles.centerText} />
          </View>
        ) : null}

        {/* CAPTION & LOCATION PILL */}
        <View style={styles.storyContentZone}>
          {current.locationTag ? (
            <TouchableOpacity
              onPress={() => current.locationTag && onTapLocationTag?.(current.locationTag.id)}
              style={styles.locationPill}
              accessibilityRole="button"
            >
              <MapPin size={11} color="#FFFFFF" />
              <Text style={styles.locationText}>{current.locationTag.name}</Text>
            </TouchableOpacity>
          ) : null}
          {current.caption && current.captionStyle !== "CENTER" ? (
            <MentionText text={current.caption} style={styles.captionText} />
          ) : null}
        </View>

        {isOwn ? (
          !current.id.startsWith("local_") && (
            <StoryOwnBar
              viewCount={viewCount}
              commentCount={social.commentCounts[current.id] ?? 0}
              bottomInset={insets.bottom}
              onOpenViewers={() => setSheet("viewers")}
              onOpenComments={() => setSheet("comments")}
            />
          )
        ) : (
          <StoryReplyBar
            name={current.name}
            bottomInset={insets.bottom}
            sentNote={sentNote}
            liked={!!social.liked[current.id]}
            commentCount={social.commentCounts[current.id] ?? 0}
            onSend={(text) => sendToAuthor(`Replied to your story: ${text}`)}
            onReact={(emoji) => sendToAuthor(`Reacted ${emoji} to your story`)}
            onToggleLike={() => social.toggleLike(current.id)}
            onOpenComments={() => setSheet("comments")}
            onTypingChange={setIsTyping}
          />
        )}
        {sheet === "comments" && (
          <StoryCommentsSheet
            storyId={current.id}
            myId={profile.id}
            isOwnStory={isOwn}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet === "viewers" && <StoryViewersSheet storyId={current.id} onClose={() => setSheet(null)} />}
        <ActionMenu actions={menu} onClose={() => setMenu(null)} />
        <ReportSheetHost scope="story" />
      </KeyboardAvoidingView>
    </Modal>
  );
}
