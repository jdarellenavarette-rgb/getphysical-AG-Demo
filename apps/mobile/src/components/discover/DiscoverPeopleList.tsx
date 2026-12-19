import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { Users } from "lucide-react-native";
import { FlashList } from "@shopify/flash-list";
import { useThemeStore } from "../../theme/theme";
import { usePeopleSearch } from "../../hooks/usePeopleSearch";
import { usePersonSheet } from "../../store/personSheetStore";
import { athleteProfileFromPost } from "../../lib/athleteProfile";
import { PersonRow } from "../common/PersonRow";

/** Discover's "People" filter: the search box finds people by name or @username. */
export function DiscoverPeopleList({ query }: { query: string }) {
  const { colors } = useThemeStore();
  const search = usePeopleSearch(query);
  const message = (title: string, body: string, retry?: () => void) => (
    <View style={styles.center}>
      <Users size={32} color={colors.textMuted} />
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.body, { color: colors.textMuted }]}>{body}</Text>
      {retry && (
        <TouchableOpacity
          onPress={retry}
          style={[styles.retry, { backgroundColor: colors.accentSolid }]}
          accessibilityRole="button"
        >
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  switch (search.status) {
    case "idle":
      return message("Find people", "Type a name or @username in the search box above.");
    case "loading":
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.textMuted} />
        </View>
      );
    case "signed_out":
      return message("Sign in to find people", search.message);
    case "error":
    case "offline":
      return message("Search didn't work", search.message, search.retry);
    case "results":
      if (search.people.length === 0)
        return message(`No one called "${query.trim()}"`, "Check the spelling, or try their @username.");
      return (
        <FlashList
          data={search.people}
          keyExtractor={(person) => person.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 110 }}
          renderItem={({ item }) => (
            <PersonRow
              person={item}
              onOpen={(p) => usePersonSheet.getState().show(athleteProfileFromPost(p.id, p.name, p.avatar_url))}
            />
          )}
        />
      );
  }
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 40 },
  title: { fontSize: 16, fontWeight: "700" },
  body: { fontSize: 13, textAlign: "center", lineHeight: 19 },
  retry: { marginTop: 6, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
