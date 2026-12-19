import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Modal } from "../common/Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import { ArrowLeft, CalendarDays, CloudOff, WifiOff } from "lucide-react-native";
import type { UpcomingEventRow } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { useEvents } from "../../hooks/useEvents";
import { useRequireAccount } from "../../hooks/useRequireAccount";
import { EmptyState } from "../common/EmptyState";
import { EventRow } from "./EventRow";

interface EventsModalProps {
  visible: boolean;
  onClose: () => void;
}

/** Events from venues and organizers that a person can sign up for without scanning a code. */
export function EventsModal({ visible, onClose }: EventsModalProps) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const { colors } = useThemeStore();
  const { state, refresh, signUp, cancel } = useEvents(visible);
  const requireAccount = useRequireAccount();
  const askToSignIn = () => requireAccount("sign up for events");

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View {...edgeBack} style={[styles.container, { backgroundColor: colors.bgScreen }]}>
        <View
          style={[
            styles.topBar,
            { paddingTop: insets.top + 10, borderBottomColor: colors.borderColor, backgroundColor: colors.bgHeader },
          ]}
        >
          <TouchableOpacity onPress={onClose} style={styles.backBtn} accessibilityRole="button">
            <ArrowLeft size={20} color={colors.textPrimary} />
            <Text style={[styles.backBtnText, { color: colors.textPrimary }]}>Back</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Events</Text>
          <View style={{ width: 60 }} />
        </View>

        {state.status === "loading" ? (
          // Same outline as the loaded list, so nothing jumps when the events arrive.
          <View accessibilityLabel="Loading events" style={styles.listContent}>
            {[0, 1, 2].map((row) => (
              <View key={row} style={[styles.skeleton, { backgroundColor: colors.bgCardSecondary }]} />
            ))}
          </View>
        ) : state.status === "error" ? (
          <EmptyState
            icon={state.offline ? WifiOff : CloudOff}
            title={state.offline ? "You're offline" : "Couldn't load events"}
            body={state.message}
            actionLabel="Retry"
            onAction={refresh}
          />
        ) : state.events.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No events coming up"
            body="When a venue or an organizer publishes an event, you can sign up for it here."
            actionLabel="Check again"
            onAction={refresh}
          />
        ) : (
          <>
            {state.stale ? (
              <Text style={[styles.staleNote, { color: colors.textMuted }]}>
                Couldn't refresh. This is the list as last loaded.
              </Text>
            ) : null}
            <FlashList<UpcomingEventRow>
              data={state.events}
              keyExtractor={(event) => event.id}
              renderItem={({ item }) => (
                <EventRow event={item} onSignUp={signUp} onCancel={cancel} requireAccount={askToSignIn} />
              )}
              contentContainerStyle={styles.listContent}
              onRefresh={refresh}
              refreshing={state.refreshing}
            />
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { flexDirection: "row", alignItems: "center", minWidth: 60, minHeight: 44 },
  backBtnText: { fontSize: 13, fontWeight: "600", marginLeft: 4 },
  headerTitle: { fontSize: 16, fontWeight: "700" },
  listContent: { padding: 16, paddingBottom: 60 },
  staleNote: { fontSize: 12, paddingHorizontal: 16, paddingTop: 12 },
  skeleton: { height: 170, borderRadius: 16, marginBottom: 12, opacity: 0.6 },
});
