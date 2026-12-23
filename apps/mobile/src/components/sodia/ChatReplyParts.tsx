import React, { useMemo, useRef } from "react";
import { Animated, PanResponder, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { CrmChatMessage } from "sodia-core";
import { Reply, X } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { haptics } from "../../lib/haptics";

/** How far a message must be dragged to the right to reply to it. */
const REPLY_DISTANCE = 56;

/** What a quoted message shows: its words, or what it was when it has none. */
export function replySnippet(message: CrmChatMessage | undefined): string {
  if (!message) return "Original message";
  if (message.unsent) return "Message unsent";
  return message.text || (message.attachment ? "Attachment" : "Message");
}

/** Drag a message to the right to reply to it, as in Messenger and Instagram. */
export function SwipeToReply({ onReply, children }: { onReply?: () => void; children: React.ReactNode }) {
  const dx = useRef(new Animated.Value(0)).current;
  const reply = useRef(onReply);
  reply.current = onReply;
  const handlers = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => !!reply.current && g.dx > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
        onPanResponderMove: (_e, g) => dx.setValue(Math.min(Math.max(0, g.dx), REPLY_DISTANCE + 24)),
        onPanResponderRelease: (_e, g) => {
          if (g.dx >= REPLY_DISTANCE) {
            haptics.tap();
            reply.current?.();
          }
          Animated.spring(dx, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
        },
        onPanResponderTerminate: () => Animated.spring(dx, { toValue: 0, useNativeDriver: true }).start(),
      }).panHandlers,
    [dx],
  );
  const iconOpacity = dx.interpolate({ inputRange: [0, REPLY_DISTANCE], outputRange: [0, 1], extrapolate: "clamp" });
  return (
    <View {...handlers}>
      <Animated.View style={[styles.swipeIcon, { opacity: iconOpacity }]} pointerEvents="none">
        <Reply size={18} color="#8E8E93" />
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: dx }] }}>{children}</Animated.View>
    </View>
  );
}

/** The message being replied to, above the message box. */
export function ReplyBar({ name, text, onCancel }: { name: string; text: string; onCancel: () => void }) {
  const { colors } = useThemeStore();
  return (
    <View style={[styles.bar, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <Reply size={18} color={colors.accent} />
      <View style={styles.barMeta}>
        <Text style={[styles.barName, { color: colors.textPrimary }]}>Replying to {name}</Text>
        <Text style={[styles.barText, { color: colors.textMuted }]} numberOfLines={1}>
          {text}
        </Text>
      </View>
      <TouchableOpacity onPress={onCancel} accessibilityRole="button" accessibilityLabel="Cancel reply">
        <X size={18} color={colors.textMuted} />
      </TouchableOpacity>
    </View>
  );
}

/** Inside a bubble: the message it replies to. */
export function QuotedReply({ name, text, light }: { name: string; text: string; light: boolean }) {
  const { colors } = useThemeStore();
  return (
    <View
      style={[
        styles.quote,
        {
          backgroundColor: light ? "rgba(255,255,255,0.18)" : colors.bgScreen,
          borderLeftColor: light ? "rgba(255,255,255,0.7)" : colors.accent,
        },
      ]}
      accessibilityLabel={`Reply to ${name}: ${text}`}
    >
      <Text style={[styles.quoteName, { color: light ? "#FFFFFF" : colors.textPrimary }]}>{name}</Text>
      <Text
        style={[styles.quoteText, { color: light ? "rgba(255,255,255,0.85)" : colors.textMuted }]}
        numberOfLines={2}
      >
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  swipeIcon: { position: "absolute", left: 14, top: 0, bottom: 0, justifyContent: "center" },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 12,
    marginBottom: 6,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  barMeta: { flex: 1 },
  barName: { fontSize: 13, fontWeight: "600" },
  barText: { fontSize: 12, marginTop: 1 },
  quote: { borderLeftWidth: 3, borderRadius: 8, padding: 8, marginBottom: 6 },
  quoteName: { fontSize: 12, fontWeight: "700" },
  quoteText: { fontSize: 13, marginTop: 1 },
});
