import React from "react";
import { View, Text, Pressable, TouchableOpacity } from "react-native";
import { Ban, Radio, Tag, Timer } from "../../theme/icons";
import { groupReactions, type CrmChatMessage } from "sodia-core";
import { SATIN_INK, satin } from "../../theme/brand";
import { useThemeStore } from "../../theme/theme";
import { isOwnMessage } from "../../store/crmMessagingStore";
import { chatStyles as styles } from "./DMChatView.styles";
import { MessageAttachment } from "./MessageAttachment";
import { LinkedText } from "./LinkedText";
import { QuotedReply } from "./ChatReplyParts";
import { LinkCard } from "./LinkCard";

interface ChatBubbleProps {
  msg: CrmChatMessage;
  myId: string | null;
  /** Opens the message's actions: react, edit, unsend, delete. */
  onLongPress?: () => void;
  /** The message this one replies to. */
  quoted?: { name: string; text: string };
  /** Tapping a reaction puts mine on (or takes it off). */
  onToggleReaction?: (emoji: string) => void;
}

/** One message: a business broadcast card, or a bubble with text, links, an attachment and reactions. */
export function ChatBubble({ msg, myId, quoted, onLongPress, onToggleReaction }: ChatBubbleProps) {
  const { colors } = useThemeStore();
  if (msg.isCrmBroadcast && msg.broadcastData) {
    return (
      <View style={[styles.broadcastCard, { backgroundColor: colors.bgCard, borderColor: colors.accent }]}>
        <View style={styles.broadcastHeader}>
          <View style={styles.broadcastTag}>
            <Radio size={10} color={SATIN_INK} />
            <Text style={styles.broadcastTagText}>Official facility broadcast</Text>
          </View>
          <Text style={[styles.broadcastTime, { color: colors.textMuted }]}>{msg.time}</Text>
        </View>
        <Text style={[styles.broadcastTitle, { color: colors.textPrimary }]}>{msg.broadcastData.title}</Text>
        <Text style={[styles.broadcastBody, { color: colors.textSecondary }]}>{msg.broadcastData.body}</Text>
        {msg.broadcastData.promoCode ? (
          <View style={[styles.promoCodePill, { backgroundColor: colors.accentMuted }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Tag size={12} color={colors.accent} />
              <Text style={[styles.promoCodeLabel, { color: colors.accent }]}>Voucher credit code:</Text>
            </View>
            <Text style={[styles.promoCodeVal, { color: colors.accent }]}>{msg.broadcastData.promoCode}</Text>
          </View>
        ) : null}
      </View>
    );
  }

  const isOutgoing = isOwnMessage(msg.senderId);
  // White ink on the satin bubble (every theme but Pearl, whose light satin takes dark ink).
  const lightInk = isOutgoing && SATIN_INK === "#FFFFFF";
  const muted = lightInk ? "rgba(255,255,255,0.7)" : colors.textMuted;
  const reactions = groupReactions(msg.reactions ?? [], myId);
  if (msg.unsent) {
    return (
      <Pressable
        onLongPress={onLongPress}
        style={[isOutgoing ? styles.outgoingBubble : styles.incomingBubble, styles.unsentBubble]}
        accessibilityLabel={isOutgoing ? "You unsent a message" : "Message unsent"}
      >
        <View style={styles.unsentRow}>
          <Ban size={13} color={colors.textMuted} />
          <Text style={[styles.unsentText, { color: colors.textMuted }]}>
            {isOutgoing ? "You unsent a message" : "Message unsent"}
          </Text>
        </View>
      </Pressable>
    );
  }
  return (
    <Pressable
      onLongPress={onLongPress}
      delayLongPress={350}
      accessibilityHint="Long press to react, edit or delete"
      style={[
        isOutgoing ? styles.outgoingBubble : styles.incomingBubble,
        isOutgoing ? satin : { backgroundColor: colors.bgCard },
        !isOutgoing && { borderColor: colors.borderColor, borderWidth: 1 },
      ]}
    >
      {quoted && <QuotedReply name={quoted.name} text={quoted.text} light={lightInk} />}
      {msg.attachment && (
        <MessageAttachment attachment={msg.attachment} sending={msg.id.startsWith("pending_")} light={lightInk} />
      )}
      {msg.text ? (
        <LinkedText
          text={msg.text}
          style={[styles.bubbleText, { color: isOutgoing ? SATIN_INK : colors.textPrimary }]}
          linkColor={isOutgoing ? SATIN_INK : colors.accent}
        />
      ) : null}
      {msg.text && !msg.attachment ? <LinkCard text={msg.text} light={lightInk} /> : null}
      <View style={{ flexDirection: "row", alignItems: "center", alignSelf: "flex-end", gap: 4 }}>
        {msg.expiresAt ? <Timer size={10} color={muted} accessibilityLabel="Disappearing message" /> : null}
        {msg.editedAt ? <Text style={[styles.bubbleTime, { color: muted }]}>edited</Text> : null}
        <Text style={[styles.bubbleTime, { color: muted }]}>{msg.time}</Text>
      </View>
      {reactions.length > 0 && (
        <View style={[styles.reactionRow, isOutgoing ? styles.reactionRowOut : styles.reactionRowIn]}>
          {reactions.map((r) => (
            <TouchableOpacity
              key={r.emoji}
              onPress={() => onToggleReaction?.(r.emoji)}
              style={[
                styles.reactionChip,
                { backgroundColor: colors.bgCard, borderColor: r.mine ? colors.accent : colors.borderColor },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${r.emoji} ${r.count}${r.mine ? ", including you" : ""}`}
            >
              <Text style={styles.reactionEmoji}>{r.emoji}</Text>
              {r.count > 1 ? (
                <Text style={[styles.reactionCount, { color: colors.textPrimary }]}>{r.count}</Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </Pressable>
  );
}
