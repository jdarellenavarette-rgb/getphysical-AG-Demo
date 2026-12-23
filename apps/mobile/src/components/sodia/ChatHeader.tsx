import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { Avatar } from "../common/Avatar";
import { setDisappearing } from "../../store/chatAttachmentSend";
import { chatStyles as styles } from "./DMChatView.styles";
import { DisappearingMenu } from "./DisappearingMenu";
import { ChatSafetyButton } from "./ChatSafety";
import type { DMThread } from "./InboxView";

/** The chat's top bar: back, who it is with, "typing…" or when they were last active, and its settings. */
export function ChatHeader({
  thread,
  live,
  isMemberChat,
  status,
  onBack,
}: {
  thread: DMThread;
  /** The chat's current settings, which change while it is open. */
  live: DMThread;
  isMemberChat: boolean;
  /** "typing…", "Active now", "Active 5m ago", or nothing. */
  status: string | null;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeStore();
  return (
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
        ) : status ? (
          <Text style={[styles.headerStatus, { color: colors.textMuted }]}>{status}</Text>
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
  );
}
