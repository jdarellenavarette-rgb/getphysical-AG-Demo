import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { CalendarDays, Ticket } from "lucide-react-native";
import type { BusinessFeedRow } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { formatTimeAgo } from "../../services/messagingService";
import { formatDayTime } from "../../lib/manilaTime";
import { formatPhp } from "../../lib/passDisplay";
import { Avatar } from "../common/Avatar";

interface BusinessPostCardProps {
  post: BusinessFeedRow;
  /** Opens the business's sheet, when it is a venue the app lists. */
  onOpenBusiness?: (facilityId: string) => void;
  /** Opens the events list, for a post that invites people to an event. */
  onOpenEvents?: () => void;
}

/** A post written by a business in the Business Suite, shown to its followers and members. */
export function BusinessPostCard({ post, onOpenBusiness, onOpenEvents }: BusinessPostCardProps) {
  const { colors } = useThemeStore();
  const open = onOpenBusiness ? () => onOpenBusiness(post.facility_id) : undefined;

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <TouchableOpacity
        onPress={open}
        disabled={!open}
        style={styles.header}
        accessibilityRole={open ? "button" : "text"}
        accessibilityLabel={open ? `Open ${post.business_name}` : post.business_name}
      >
        <Avatar uri={post.logo_url} name={post.business_name} size={36} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
            {post.business_name}
          </Text>
          <Text style={[styles.meta, { color: colors.textMuted }]}>{formatTimeAgo(post.published_at)}</Text>
        </View>
      </TouchableOpacity>
      <Text style={[styles.body, { color: colors.textPrimary }]}>{post.body}</Text>

      {post.event_title && post.event_starts_at ? (
        <TouchableOpacity
          onPress={onOpenEvents}
          disabled={!onOpenEvents}
          style={[styles.link, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
          accessibilityRole="button"
          accessibilityLabel={`See event: ${post.event_title}`}
        >
          <CalendarDays size={15} color={colors.accent} />
          <Text style={[styles.linkText, { color: colors.textPrimary }]} numberOfLines={1}>
            {post.event_title} · {formatDayTime(post.event_starts_at)}
          </Text>
        </TouchableOpacity>
      ) : post.product_name ? (
        <TouchableOpacity
          onPress={open}
          disabled={!open}
          style={[styles.link, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
          accessibilityRole="button"
          accessibilityLabel={`See plan: ${post.product_name}`}
        >
          <Ticket size={15} color={colors.accent} />
          <Text style={[styles.linkText, { color: colors.textPrimary }]} numberOfLines={1}>
            {post.product_name}
            {post.product_price_php !== null ? ` · ${formatPhp(post.product_price_php)}` : ""}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, borderRadius: 16, borderWidth: 1, padding: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  name: { fontSize: 14, fontWeight: "700" },
  meta: { fontSize: 11, marginTop: 1 },
  body: { fontSize: 14, lineHeight: 20, marginTop: 10 },
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    marginTop: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  linkText: { fontSize: 13, fontWeight: "600", flex: 1 },
});
