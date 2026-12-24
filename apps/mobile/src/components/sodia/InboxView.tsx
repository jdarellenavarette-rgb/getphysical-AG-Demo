import { FlashList } from "@shopify/flash-list";
import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Search, ArrowLeft } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { useCrmMessagingStore } from "../../store/crmMessagingStore";
import { Avatar } from "../common/Avatar";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { NewChatButton } from "./NewChatButton";
import { SATIN_INK, satin } from "../../theme/brand";
import { Refreshable } from "../common/Refreshable";

export interface DMThread {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  timeAgo: string;
  unreadCount: number;
  isOnline?: boolean;
  type: "direct" | "coach" | "group" | "facility";
  badgeText?: string;
  /** In a direct chat, the other person (for block and report). */
  otherUserId?: string;
  /** Disappearing-message timer of a chat between members, in seconds; null when off. */
  disappearAfterSeconds?: number | null;
}

interface InboxViewProps {
  onBack: () => void;
  onSelectThread: (thread: DMThread) => void;
}

export function InboxView({ onBack, onSelectThread }: InboxViewProps) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onBack());
  const { colors } = useThemeStore();
  const [searchQuery, setSearchQuery] = useState("");

  const { threads, markThreadAsRead, syncState, refreshInbox } = useCrmMessagingStore();

  const filteredThreads = threads.filter((t) =>
    searchQuery.trim() === ""
      ? true
      : t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.lastMessage.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <View {...edgeBack} style={[styles.container, { backgroundColor: colors.bgScreen }]}>
      {/* HEADER */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 6,
            height: insets.top + 54,
            backgroundColor: colors.bgHeader,
            borderBottomColor: colors.borderColor,
          },
        ]}
      >
        <TouchableOpacity
          onPress={onBack}
          style={styles.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel="Close messages"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Messages</Text>
        <NewChatButton onSelectThread={onSelectThread} />
      </View>

      {/* SEARCH BOX */}
      <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
        <Search size={15} color={colors.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: colors.textPrimary }]}
          placeholder="Search messages..."
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
          accessibilityLabel="Search messages"
        />
      </View>

      {/* THREADS LIST */}
      <Refreshable onRefresh={refreshInbox}>
        <FlashList
          style={styles.threadList}
          showsVerticalScrollIndicator={false}
          data={filteredThreads}
          keyExtractor={(t) => t.id}
          ListHeaderComponent={
            <>
              {syncState === "error" && (
                <View style={styles.syncNote}>
                  <Text style={[styles.emptyText, { color: colors.textMuted, paddingVertical: 0 }]}>
                    Couldn't load your messages. Check your connection.
                  </Text>
                  <TouchableOpacity
                    onPress={() => void refreshInbox()}
                    accessibilityRole="button"
                    style={styles.retryBtn}
                  >
                    <Text style={styles.retryText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              )}
              {syncState === "loading" && threads.length === 0 && (
                <ActivityIndicator style={{ marginTop: 32 }} color={colors.accent} />
              )}
              {syncState !== "loading" && syncState !== "error" && filteredThreads.length === 0 && (
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {searchQuery.trim()
                    ? `No conversations match "${searchQuery.trim()}".`
                    : syncState === "signed_out"
                      ? "Sign in to send and receive messages."
                      : "No messages yet. Message someone from their profile to start a conversation."}
                </Text>
              )}
            </>
          }
          renderItem={({ item: t }) => (
            <TouchableOpacity
              onPress={() => {
                markThreadAsRead(t.id);
                onSelectThread(t);
              }}
              style={[styles.threadItem, { borderBottomColor: colors.borderColor }]}
            >
              <View style={styles.avatarContainer}>
                <Avatar uri={t.avatar} name={t.name} size={52} style={styles.avatar} />
                {t.isOnline && <View style={[styles.onlineBadge, { borderColor: colors.bgScreen }]} />}
              </View>

              <View style={styles.threadMeta}>
                <View style={styles.topMetaRow}>
                  <Text style={[styles.threadName, { color: colors.textPrimary }]}>{t.name}</Text>
                  {t.badgeText && (
                    <View style={[styles.badgePill, { backgroundColor: colors.accentMuted }]}>
                      <Text style={[styles.badgePillText, { color: colors.accent }]}>{t.badgeText}</Text>
                    </View>
                  )}
                  <Text style={[styles.threadTime, { color: colors.textMuted }]}>{t.timeAgo}</Text>
                </View>
                <View style={styles.snippetRow}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.lastMessage,
                      { color: colors.textSecondary },
                      t.unreadCount > 0 && { color: colors.textPrimary, fontWeight: "600" },
                    ]}
                  >
                    {t.lastMessage}
                  </Text>
                  {t.unreadCount > 0 ? <View style={[styles.unreadDot, { backgroundColor: colors.accent }]} /> : null}
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      </Refreshable>
    </View>
  );
}

const styles = StyleSheet.create({
  syncNote: { alignItems: "center", gap: 10, paddingVertical: 24 },
  retryBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, ...satin },
  retryText: { color: SATIN_INK, fontWeight: "700", fontSize: 13 },
  emptyText: { textAlign: "center", fontSize: 13, lineHeight: 19, paddingVertical: 40, paddingHorizontal: 32 },
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  backBtn: { minWidth: 44, minHeight: 44, justifyContent: "center", alignItems: "center" },
  headerTitle: { fontSize: 16, fontWeight: "700" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 12,
    height: 38,
    gap: 8,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 13 },
  notesTray: { paddingVertical: 12, borderBottomWidth: 1 },
  notesScroll: { paddingHorizontal: 16, gap: 14 },
  noteItem: { alignItems: "center", width: 72 },
  bubbleCloud: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, marginBottom: 4, maxWidth: 74 },
  bubbleCloudText: { fontSize: 9, fontWeight: "600", textAlign: "center" },
  noteAvatarWrap: { position: "relative", width: 50, height: 50 },
  noteAvatar: { width: "100%", height: "100%", borderRadius: 25 },
  noteAddPill: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    ...satin,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  noteName: { fontSize: 10, fontWeight: "600", marginTop: 4, textAlign: "center" },
  tabRow: { flexDirection: "row", paddingHorizontal: 16, marginTop: 10, borderBottomWidth: 1, gap: 16 },
  threadList: { flex: 1, paddingHorizontal: 16, paddingTop: 4 },
  threadItem: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1 },
  avatarContainer: { position: "relative" },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  onlineBadge: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#10B981",
    borderWidth: 2,
  },
  threadMeta: { flex: 1, marginLeft: 12 },
  topMetaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  threadName: { fontSize: 14, fontWeight: "600", flex: 1 },
  badgePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 6,
  },
  badgePillText: { fontSize: 9, fontWeight: "700" },
  threadTime: { fontSize: 11 },
  snippetRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  lastMessage: { fontSize: 12, flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 8 },
});
