import React from "react";
import { View, Text } from "react-native";
import { Radio, Tag, Timer } from "lucide-react-native";
import type { CrmChatMessage } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { isOwnMessage } from "../../store/crmMessagingStore";
import { chatStyles as styles } from "./DMChatView.styles";
import { MessageAttachment } from "./MessageAttachment";
import { LinkedText } from "./LinkedText";

/** One message: a business broadcast card, or a bubble with text, links and an attachment. */
export function ChatBubble({ msg }: { msg: CrmChatMessage }) {
  const { colors } = useThemeStore();
  if (msg.isCrmBroadcast && msg.broadcastData) {
    return (
      <View style={[styles.broadcastCard, { backgroundColor: colors.bgCard, borderColor: "#E11D48" }]}>
        <View style={styles.broadcastHeader}>
          <View style={styles.broadcastTag}>
            <Radio size={10} color="#FFFFFF" />
            <Text style={styles.broadcastTagText}>OFFICIAL FACILITY BROADCAST</Text>
          </View>
          <Text style={[styles.broadcastTime, { color: colors.textMuted }]}>{msg.time}</Text>
        </View>
        <Text style={[styles.broadcastTitle, { color: colors.textPrimary }]}>{msg.broadcastData.title}</Text>
        <Text style={[styles.broadcastBody, { color: colors.textSecondary }]}>{msg.broadcastData.body}</Text>
        {msg.broadcastData.promoCode ? (
          <View style={styles.promoCodePill}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Tag size={12} color="#E11D48" />
              <Text style={styles.promoCodeLabel}>VOUCHER CREDIT CODE:</Text>
            </View>
            <Text style={styles.promoCodeVal}>{msg.broadcastData.promoCode}</Text>
          </View>
        ) : null}
      </View>
    );
  }

  const isOutgoing = isOwnMessage(msg.senderId);
  const muted = isOutgoing ? "rgba(255,255,255,0.7)" : colors.textMuted;
  return (
    <View
      style={[
        isOutgoing ? styles.outgoingBubble : styles.incomingBubble,
        { backgroundColor: isOutgoing ? colors.accent : colors.bgCard },
        !isOutgoing && { borderColor: colors.borderColor, borderWidth: 1 },
      ]}
    >
      {msg.attachment && (
        <MessageAttachment attachment={msg.attachment} sending={msg.id.startsWith("pending_")} light={isOutgoing} />
      )}
      {msg.text ? (
        <LinkedText
          text={msg.text}
          style={[styles.bubbleText, { color: isOutgoing ? "#FFFFFF" : colors.textPrimary }]}
          linkColor={isOutgoing ? "#FFFFFF" : "#2563EB"}
        />
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center", alignSelf: "flex-end", gap: 4 }}>
        {msg.expiresAt ? <Timer size={10} color={muted} accessibilityLabel="Disappearing message" /> : null}
        <Text style={[styles.bubbleTime, { color: muted }]}>{msg.time}</Text>
      </View>
    </View>
  );
}
