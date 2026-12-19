import React, { useEffect } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Modal } from "../common/Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import { ArrowLeft, CloudOff, LogIn, UserRound } from "lucide-react-native";
import type { MyCoachRow } from "sodia-core";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useMemberStore } from "../../store/memberStore";
import { useThemeStore } from "../../theme/theme";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { EmptyState } from "../common/EmptyState";
import { CoachRow } from "./CoachRow";

interface MyCoachesModalProps {
  visible: boolean;
  onClose: () => void;
}

/** The member's coaches: invitations to answer first, then the coaches they work with. */
export function MyCoachesModal({ visible, onClose }: MyCoachesModalProps) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const { colors } = useThemeStore();
  const { isGuest, setIsGuest } = useEcosystemStore();
  const { coaches, coachesSync, coachesError, refreshCoaches } = useMemberStore();

  // A coach can invite or remove a client at any time, so reload on every open.
  useEffect(() => {
    if (visible && !isGuest) void refreshCoaches();
  }, [visible, isGuest, refreshCoaches]);

  const signedOut = isGuest || coachesSync === "signed_out";
  const hasRows = coaches.length > 0;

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
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>My coaches</Text>
          <View style={{ width: 60 }} />
        </View>

        {signedOut ? (
          <EmptyState
            icon={LogIn}
            title="Sign in to see your coaches"
            body="A coach invites you by your username."
            actionLabel="Sign in"
            onAction={() => {
              onClose();
              // Leaving guest mode returns to the sign-in screen.
              setIsGuest(false);
            }}
          />
        ) : hasRows ? (
          <>
            {coachesSync === "error" ? (
              <Text style={[styles.staleNote, { color: colors.textMuted }]}>
                Couldn't refresh. This is the list as last loaded.
              </Text>
            ) : null}
            <FlashList<MyCoachRow>
              data={coaches}
              keyExtractor={(row) => row.coach_id}
              renderItem={({ item }) => <CoachRow coach={item} />}
              contentContainerStyle={styles.listContent}
              onRefresh={() => void refreshCoaches()}
              refreshing={coachesSync === "loading"}
            />
          </>
        ) : coachesSync === "error" ? (
          <EmptyState
            icon={CloudOff}
            title="Couldn't load your coaches"
            body={coachesError ?? "Something went wrong. Please retry."}
            actionLabel="Retry"
            onAction={() => void refreshCoaches()}
          />
        ) : coachesSync === "ready" ? (
          <EmptyState
            icon={UserRound}
            title="No coach yet"
            body="When a coach invites you by your username, the invitation shows up here for you to accept or decline."
          />
        ) : (
          // Same outline as the loaded list, so nothing jumps when the coaches arrive.
          <View accessibilityLabel="Loading your coaches" style={styles.listContent}>
            {[0, 1, 2].map((row) => (
              <View key={row} style={[styles.skeleton, { backgroundColor: colors.bgCardSecondary }]} />
            ))}
          </View>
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
  skeleton: { height: 120, borderRadius: 16, marginBottom: 12, opacity: 0.6 },
});
