import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { Modal } from "../common/Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Bell } from "../../theme/icons";
import { FlashList } from "@shopify/flash-list";
import { groupActivity, type ActivityRow } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { useActivityStore } from "../../store/activityStore";
import { ActivityItem } from "./ActivityItem";
import { SATIN_INK, satin } from "../../theme/brand";
import { Refreshable } from "../common/Refreshable";
import { PostModal } from "./PostModal";

interface ActivityViewProps {
  visible: boolean;
  onBack: () => void;
  /** An entry about a post opens its comments. */
  onOpenPost: (postId: string) => void;
  onOpenPerson: (userId: string, name: string, avatar: string | null) => void;
  /** A coach's invitation opens My Coaches, where it is answered. */
  onOpenCoaches: () => void;
}

/** Likes, comments, followers, follow requests and coach invitations, newest first. */
export function ActivityView({ visible, onBack, onOpenPost, onOpenPerson, onOpenCoaches }: ActivityViewProps) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onBack());
  const { colors } = useThemeStore();
  const { items, sync, error, refresh, answerRequest } = useActivityStore();

  // Opening the list loads it and counts everything in it as seen.
  useEffect(() => {
    if (visible) void refresh().then(() => useActivityStore.getState().markSeen());
  }, [visible, refresh]);

  // A comment, a reply or a comment like opens the comments; a like or mention opens the post, as in Meta's apps.
  const [postId, setPostId] = useState<string | null>(null);
  const open = (row: ActivityRow) => {
    if (row.kind === "COACH_INVITE") onOpenCoaches();
    else if (row.post_id && ["COMMENT", "COMMENT_REPLY", "COMMENT_LIKE"].includes(row.kind)) onOpenPost(row.post_id);
    else if (row.post_id) setPostId(row.post_id);
    else onOpenPerson(row.actor_id, row.actor_name, row.actor_avatar);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onBack}>
      <View {...edgeBack} style={[styles.container, { backgroundColor: colors.bgScreen }]}>
        <View
          style={[
            styles.header,
            {
              paddingTop: insets.top + 6,
              height: insets.top + 54,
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
            accessibilityLabel="Close activity"
          >
            <ArrowLeft size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Activity</Text>
          <View style={styles.backBtn} />
        </View>

        {items.length > 0 ? (
          <Refreshable onRefresh={refresh}>
            <FlashList
              data={groupActivity(items)}
              keyExtractor={(group) => group.row.id}
              renderItem={({ item }) => (
                <ActivityItem
                  group={item}
                  onOpen={open}
                  onOpenPerson={(row) => onOpenPerson(row.actor_id, row.actor_name, row.actor_avatar)}
                  onAnswer={answerRequest}
                />
              )}
            />
          </Refreshable>
        ) : sync === "loading" || sync === "idle" ? (
          <View style={styles.emptyState}>
            <ActivityIndicator color={colors.textMuted} />
          </View>
        ) : sync === "error" ? (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Activity didn&apos;t load</Text>
            <Text style={[styles.emptyBody, { color: colors.textMuted }]}>{error}</Text>
            <TouchableOpacity onPress={() => void refresh()} style={[styles.retry, satin]} accessibilityRole="button">
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Bell size={36} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No activity yet</Text>
            <Text style={[styles.emptyBody, { color: colors.textMuted }]}>
              Likes, comments, new followers and coach invitations show up here.
            </Text>
          </View>
        )}
      </View>
      <PostModal
        postId={postId}
        onClose={() => setPostId(null)}
        onOpenComments={(id) => {
          setPostId(null);
          onOpenPost(id);
        }}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  backBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 16, fontWeight: "700" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, gap: 10 },
  emptyTitle: { fontSize: 16, fontWeight: "700" },
  emptyBody: { fontSize: 13, textAlign: "center", lineHeight: 19 },
  retry: { marginTop: 6, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: SATIN_INK, fontSize: 13, fontWeight: "700" },
});
