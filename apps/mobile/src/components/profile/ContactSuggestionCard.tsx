import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { HelpCircle } from "../../theme/icons";
import type { ContactSuggestionRow } from "sodia-core";
import { useMemberStore } from "../../store/memberStore";
import { useThemeStore } from "../../theme/theme";
import { haptics } from "../../lib/haptics";
import { SATIN_INK, satin } from "../../theme/brand";

/**
 * "Is this you?" for one record a business holds. Saying yes links it at once when it is under the
 * member's own email; otherwise the business confirms it first. Saying no hides it for good.
 */
export function ContactSuggestionCard({
  suggestion,
  onAnswered,
}: {
  suggestion: ContactSuggestionRow;
  onAnswered: (message: string) => void;
}) {
  const { colors } = useThemeStore();
  const answer = useMemberStore((state) => state.answerSuggestion);
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reply = async (isMe: boolean) => {
    if (busy) return;
    setBusy(isMe ? "yes" : "no");
    setError(null);
    const result = await answer(suggestion.contact_id, isMe);
    setBusy(null);
    if (!result.ok) {
      haptics.warning();
      return setError(result.message);
    }
    if (result.outcome === "LINKED") haptics.success();
    onAnswered(
      result.outcome === "LINKED"
        ? `Done. Your record at ${suggestion.facility_name} is now joined to your account.`
        : result.outcome === "PENDING"
          ? `Sent. ${suggestion.facility_name} will check it's you, then join the record to your account.`
          : "Thanks. We won't ask about that record again.",
    );
  };

  const button = (isMe: boolean, label: string) => (
    <TouchableOpacity
      onPress={() => void reply(isMe)}
      disabled={busy !== null}
      style={[
        styles.btn,
        isMe ? { ...satin, borderColor: "transparent" } : { borderColor: colors.borderColor },
        busy !== null && styles.dim,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled: busy !== null, busy: busy === (isMe ? "yes" : "no") }}
    >
      {busy === (isMe ? "yes" : "no") ? (
        <ActivityIndicator color={isMe ? SATIN_INK : colors.textPrimary} />
      ) : (
        <Text style={[styles.btnText, { color: isMe ? SATIN_INK : colors.textPrimary }]}>{label}</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.accent }]}>
      <View style={styles.head}>
        <HelpCircle size={18} color={colors.textSecondary} />
        <Text style={[styles.title, { color: colors.textPrimary }]}>Is this you?</Text>
      </View>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        {suggestion.facility_name} has a record for “{suggestion.record_name}”, added before you joined the app.
        {suggestion.links_at_once
          ? " It's under your email, so saying yes joins it to your account straight away."
          : " If it's you, they will check and join it to your account."}
      </Text>
      <View style={styles.actions}>
        {button(false, "Not me")}
        {button(true, "Yes, that's me")}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1.5, padding: 14, marginBottom: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 15, fontWeight: "700" },
  body: { fontSize: 13, lineHeight: 19, marginTop: 6 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  btn: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  btnText: { fontSize: 13, fontWeight: "700" },
  dim: { opacity: 0.6 },
  error: { color: "#F87171", fontSize: 12, lineHeight: 17, marginTop: 8 },
});
