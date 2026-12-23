import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useMemberStore } from "../../store/memberStore";
import { useThemeStore } from "../../theme/theme";
import { ContactSuggestionCard } from "./ContactSuggestionCard";

/** The "Is this you?" cards above the member's venues, and what happened after an answer. */
export function ContactSuggestions() {
  const { colors } = useThemeStore();
  const suggestions = useMemberStore((state) => state.suggestions);
  const [note, setNote] = useState<string | null>(null);
  if (suggestions.length === 0 && !note) return null;
  return (
    <View style={styles.wrap}>
      {note ? (
        <Text style={[styles.note, { color: colors.textSecondary }]} accessibilityRole="alert">
          {note}
        </Text>
      ) : null}
      {suggestions.map((suggestion) => (
        <ContactSuggestionCard key={suggestion.contact_id} suggestion={suggestion} onAnswered={setNote} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 4 },
  note: { fontSize: 13, lineHeight: 18, fontWeight: "600", marginBottom: 12 },
});
