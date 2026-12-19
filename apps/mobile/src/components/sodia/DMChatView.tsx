import React, { useState, useRef, useEffect } from "react";
import { View, Text, TouchableOpacity, KeyboardAvoidingView, Platform, Keyboard } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft } from "lucide-react-native";
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import type { CrmChatMessage } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { isOwnMessage, useCrmMessagingStore } from "../../store/crmMessagingStore";
import { deleteForMe, editMessage, reactToMessage, unsendMessage } from "../../store/chatMessageActions";
import { getSessionUserId } from "../../lib/supabase";
import { sendAttachment, setDisappearing } from "../../store/chatAttachmentSend";
import type { DMThread } from "./InboxView";
import { Avatar } from "../common/Avatar";
import { haptics } from "../../lib/haptics";
import { chatStyles as styles } from "./DMChatView.styles";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { ChatBubble } from "./ChatBubble";
import { ChatComposer } from "./ChatComposer";
import { DisappearingMenu } from "./DisappearingMenu";
import { MessageActionsSheet } from "./MessageActionsSheet";
import { BlockedBar, ChatSafetyButton } from "./ChatSafety";
import { ReportSheetHost } from "../safety/ReportSheet";
import { useSafetyActions } from "../../hooks/useSafetyActions";

interface DMChatViewProps {
  thread: DMThread;
  onBack: () => void;
}

/** Disappearing messages whose time is up are gone from the screen too, without waiting for a reload. */
const stillUp = (msg: CrmChatMessage, now: number) => !msg.expiresAt || Date.parse(msg.expiresAt) > now;

export function DMChatView({ thread, onBack }: DMChatViewProps) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onBack());
  const { colors } = useThemeStore();
  const { threadMessages, sendMessage, setActiveThread, lastError } = useCrmMessagingStore();
  // The chat's current settings, which change while it is open (the disappearing timer).
  const live = useCrmMessagingStore((state) => state.threads.find((t) => t.id === thread.id)) ?? thread;
  const isMemberChat = thread.type !== "facility";

  const listRef = useRef<FlashListRef<CrmChatMessage>>(null);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const messages = (threadMessages[thread.id] || []).filter((m) => stillUp(m, now));
  const [myId, setMyId] = useState<string | null>(null);
  const [selected, setSelected] = useState<CrmChatMessage | null>(null);
  const [editing, setEditing] = useState<CrmChatMessage | null>(null);
  const safety = useSafetyActions("chat");
  const iBlocked = !!thread.otherUserId && safety.isBlocked(thread.otherUserId);
  const myReaction = (msg: CrmChatMessage | null) => msg?.reactions?.find((r) => r.userId === myId)?.emoji ?? null;
  const toggleReaction = (msg: CrmChatMessage, emoji: string) =>
    void reactToMessage(thread.id, msg.id, myReaction(msg) === emoji ? null : emoji);
  const scrollToEnd = (animated: boolean) => setTimeout(() => listRef.current?.scrollToEnd({ animated }), 120);

  // Opening a chat marks it read and keeps it read while it is on screen.
  useEffect(() => {
    setActiveThread(thread.id);
    const timer = scrollToEnd(false);
    return () => {
      clearTimeout(timer);
      setActiveThread(null);
    };
  }, [thread.id, setActiveThread]);

  useEffect(() => {
    void getSessionUserId().then(setMyId);
  }, []);

  // A disappearing chat re-checks every minute which messages are still up.
  useEffect(() => {
    if (!live.disappearAfterSeconds) return;
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [live.disappearAfterSeconds]);

  useEffect(() => {
    const showEv = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEv = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEv, () => {
      setIsKeyboardOpen(true);
      scrollToEnd(true);
    });
    const hideSub = Keyboard.addListener(hideEv, () => setIsKeyboardOpen(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const sent = (promise: Promise<boolean>) => {
    haptics.tap();
    scrollToEnd(true);
    return promise;
  };

  return (
    <KeyboardAvoidingView
      {...edgeBack}
      style={[styles.container, { backgroundColor: colors.bgScreen }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 6,
            height: insets.top + 56,
            backgroundColor: colors.bgHeader,
            borderBottomColor: colors.borderColor,
          },
        ]}
      >
        <TouchableOpacity
          onPress={onBack}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Back to messages"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Avatar uri={thread.avatar} name={thread.name} size={36} style={styles.headerAvatar} />
        <View style={styles.headerMeta}>
          <Text style={[styles.headerName, { color: colors.textPrimary }]}>{thread.name}</Text>
          {live.disappearAfterSeconds ? (
            <Text style={[styles.headerStatus, { color: colors.textMuted }]}>
              Messages disappear after {live.disappearAfterSeconds === 86400 ? "24 hours" : "7 days"}
            </Text>
          ) : thread.isOnline ? (
            <Text style={styles.headerStatus}>Active now</Text>
          ) : null}
        </View>
        {isMemberChat && (
          <DisappearingMenu
            seconds={live.disappearAfterSeconds ?? null}
            onChange={(seconds) => setDisappearing(thread.id, seconds)}
          />
        )}
        <ChatSafetyButton thread={live} />
      </View>

      <View style={styles.chatViewport}>
        {messages.length === 0 ? (
          <Text style={[styles.emptyThread, { color: colors.textMuted }]}>
            No messages yet. Say hello to {thread.name}.
          </Text>
        ) : (
          <FlashList
            ref={listRef}
            data={messages}
            keyExtractor={(msg) => msg.id}
            getItemType={(msg) => (msg.isCrmBroadcast ? "broadcast" : msg.attachment ? "attachment" : "text")}
            renderItem={({ item }) => (
              <ChatBubble
                msg={item}
                myId={myId}
                onLongPress={
                  item.id.startsWith("pending_")
                    ? undefined
                    : () => {
                        haptics.tap();
                        setSelected(item);
                      }
                }
                onToggleReaction={isMemberChat ? (emoji) => toggleReaction(item, emoji) : undefined}
              />
            )}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 16 }}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          />
        )}
      </View>

      {lastError ? <Text style={styles.sendError}>{lastError}</Text> : null}

      {iBlocked ? (
        <BlockedBar thread={live} bottomPadding={Math.max(insets.bottom, 12)} />
      ) : (
        <ChatComposer
          placeholder={`Message ${thread.name}`}
          allowAttachments={isMemberChat}
          bottomPadding={isKeyboardOpen ? 10 : Math.max(insets.bottom, 12)}
          onSendText={(text) => sent(sendMessage(thread.id, text))}
          onSendAttachment={(file, caption) => sent(sendAttachment(thread.id, file, caption))}
          onError={(message) => useCrmMessagingStore.setState({ lastError: message })}
          editing={editing ? { id: editing.id, text: editing.text } : null}
          onCancelEdit={() => setEditing(null)}
          onSaveEdit={async (text) => {
            if (!editing) return false;
            if (!text && !editing.attachment) {
              useCrmMessagingStore.setState({ lastError: "A message can't be empty. Unsend it instead." });
              return false;
            }
            const target = editing;
            setEditing(null);
            return editMessage(thread.id, target.id, text);
          }}
        />
      )}

      <MessageActionsSheet
        message={selected}
        isOwn={selected ? isOwnMessage(selected.senderId) : false}
        isMemberChat={isMemberChat}
        myReaction={myReaction(selected)}
        onClose={() => setSelected(null)}
        onReact={(emoji) => selected && void reactToMessage(thread.id, selected.id, emoji)}
        onEdit={() => setEditing(selected)}
        onUnsend={() => selected && void unsendMessage(thread.id, selected.id)}
        onDeleteForMe={() => selected && void deleteForMe(thread.id, selected.id)}
        onReport={
          selected && selected.senderId !== "business"
            ? () =>
                safety.report("MESSAGE", selected.id, {
                  id: selected.senderId,
                  name: thread.type === "direct" ? thread.name : selected.senderName,
                  avatar: selected.senderAvatar,
                })
            : undefined
        }
      />
      <ReportSheetHost scope="chat" />
    </KeyboardAvoidingView>
  );
}
