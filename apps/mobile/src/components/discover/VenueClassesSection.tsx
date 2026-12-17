import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { CloudOff } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { useVenueClasses } from "../../hooks/useVenueClasses";
import { useRequireAccount } from "../../hooks/useRequireAccount";
import { ClassRow } from "./ClassRow";

/** The sheet shows the soonest classes; a venue's whole timetable is for the venue's own page. */
const MAX_SHOWN = 10;

/**
 * A venue's classes over the next week, bookable from the app. A venue with no
 * classes shows nothing here, so a gym without a timetable is not cluttered.
 */
export function VenueClassesSection({ facilityId, visible }: { facilityId: string; visible: boolean }) {
  const { colors } = useThemeStore();
  const { state, retry, book, cancel } = useVenueClasses(facilityId, visible);
  const requireAccount = useRequireAccount();
  const askToSignIn = () => requireAccount("book a class");

  if (state.status === "ready" && state.data.classes.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={[styles.header, { color: colors.textMuted }]}>CLASSES THIS WEEK</Text>
      {state.status === "loading" ? (
        <View accessibilityLabel="Loading classes" style={styles.list}>
          <View style={[styles.skeleton, { backgroundColor: colors.bgCardSecondary }]} />
          <View style={[styles.skeleton, { backgroundColor: colors.bgCardSecondary }]} />
        </View>
      ) : state.status === "error" ? (
        <View style={[styles.messageBox, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}>
          <CloudOff size={20} color="#F59E0B" />
          <Text style={[styles.messageText, { color: colors.textSecondary }]}>
            Couldn't load the classes. {state.message}
          </Text>
          <TouchableOpacity onPress={retry} style={styles.retryBtn} accessibilityRole="button">
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.list}>
          {state.data.classes.slice(0, MAX_SHOWN).map((session) => (
            <ClassRow
              key={session.id}
              session={session}
              mine={state.data.mine[session.id]}
              onBook={book}
              onCancel={cancel}
              requireAccount={askToSignIn}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 18 },
  header: { fontSize: 10, fontWeight: "800", letterSpacing: 0.8, marginBottom: 10 },
  list: { gap: 10 },
  skeleton: { height: 76, borderRadius: 14, opacity: 0.6 },
  messageBox: { alignItems: "center", gap: 8, borderRadius: 14, borderWidth: 1, padding: 18 },
  messageText: { fontSize: 13, lineHeight: 18, textAlign: "center" },
  retryBtn: { minHeight: 44, justifyContent: "center", paddingHorizontal: 20 },
  retryText: { color: "#E11D48", fontSize: 13, fontWeight: "800" },
});
