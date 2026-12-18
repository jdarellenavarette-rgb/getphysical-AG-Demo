import React from "react";
import { View, Text, TouchableOpacity, Image, StyleSheet } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Star } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import type { FacilityRow } from "sodia-core";
import type { DiscoverCoach, DiscoverCommunityClub } from "../../data/discoverData";
import type { UserCoordinates } from "../../services/locationService";
import { venueDistanceLabel, venueOccupancyLabel, venuePriceLabel } from "../../lib/venueDisplay";

type DiscoverItem =
  | { kind: "venue"; data: FacilityRow }
  | { kind: "coach"; data: DiscoverCoach }
  | { kind: "club"; data: DiscoverCommunityClub };

interface DiscoverListSectionProps {
  facilities: readonly FacilityRow[];
  coaches: readonly DiscoverCoach[];
  clubs: readonly DiscoverCommunityClub[];
  userCoords: UserCoordinates;
  onSelectFacility: (fac: FacilityRow) => void;
  onSelectCoach: (coach: DiscoverCoach) => void;
  onSelectClub: (club: DiscoverCommunityClub) => void;
  onResetFilters: () => void;
}

export function DiscoverListSection({
  facilities,
  coaches,
  clubs,
  userCoords,
  onSelectFacility,
  onSelectCoach,
  onSelectClub,
  onResetFilters,
}: DiscoverListSectionProps) {
  const { colors } = useThemeStore();
  const totalItems = facilities.length + coaches.length + clubs.length;

  if (totalItems === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Results Found</Text>
        <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
          Try adjusting your search terms or relaxing category & price filters.
        </Text>
        <TouchableOpacity onPress={onResetFilters} style={styles.emptyResetBtn}>
          <Text style={styles.emptyResetText}>Reset All Filters</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const items: DiscoverItem[] = [
    ...facilities.map((data) => ({ kind: "venue" as const, data })),
    ...coaches.map((data) => ({ kind: "coach" as const, data })),
    ...clubs.map((data) => ({ kind: "club" as const, data })),
  ];

  return (
    <FlashList
      data={items}
      keyExtractor={(item) => `${item.kind}:${item.data.id}`}
      getItemType={(item) => item.kind}
      contentContainerStyle={styles.content}
      ItemSeparatorComponent={Gap}
      renderItem={({ item }) => {
        if (item.kind === "venue") {
          const fac = item.data;
          const occupancy = venueOccupancyLabel(fac);
          const cover = fac.cover_image ?? fac.cover_url;
          return (
            <TouchableOpacity
              onPress={() => onSelectFacility(fac)}
              style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
            >
              {cover ? (
                <Image source={{ uri: cover }} style={styles.image} />
              ) : (
                <View style={[styles.image, { backgroundColor: colors.bgCardSecondary }]} />
              )}
              <View style={styles.body}>
                <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
                  {fac.name}
                </Text>
                <Text style={[styles.category, { color: colors.textMuted }]} numberOfLines={1}>
                  {fac.category}
                </Text>
                <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
                  {venueDistanceLabel(fac, userCoords) ?? fac.address}
                </Text>
                <View style={styles.bottomRow}>
                  <Text style={styles.price}>{venuePriceLabel(fac)}</Text>
                  {occupancy ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{occupancy} Inside</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </TouchableOpacity>
          );
        }
        if (item.kind === "coach") {
          const c = item.data;
          return (
            <TouchableOpacity
              onPress={() => onSelectCoach(c)}
              style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
            >
              <Image source={{ uri: c.avatar }} style={styles.avatarImage} />
              <View style={styles.body}>
                <View style={styles.topRow}>
                  <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
                    {c.name}
                  </Text>
                  <View style={styles.coachTag}>
                    <Text style={styles.coachTagText}>COACH</Text>
                  </View>
                </View>
                <Text style={[styles.category, { color: colors.textMuted }]} numberOfLines={1}>
                  {c.title}
                </Text>
                <View style={styles.ratingRow}>
                  <Star size={11} color="#F59E0B" fill="#F59E0B" />
                  <Text style={[styles.meta, { color: colors.textSecondary }]}>
                    {c.rating} ({c.reviewCount} reviews)
                  </Text>
                </View>
                <View style={styles.bottomRow}>
                  <Text style={styles.price}>₱{c.hourlyRatePhp}/hr</Text>
                  <Text style={[styles.meta, { color: colors.textMuted }]}>{c.homeFacilityName}</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }
        const cl = item.data;
        return (
          <TouchableOpacity
            onPress={() => onSelectClub(cl)}
            style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
          >
            <Image source={{ uri: cl.coverImage }} style={styles.image} />
            <View style={styles.body}>
              <View style={styles.topRow}>
                <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
                  {cl.name}
                </Text>
                <View style={styles.clubTag}>
                  <Text style={styles.clubTagText}>{cl.category.toUpperCase()}</Text>
                </View>
              </View>
              <Text style={[styles.category, { color: colors.textMuted }]} numberOfLines={1}>
                {cl.meetingPoint}
              </Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>{cl.schedule}</Text>
              <View style={styles.bottomRow}>
                <Text style={[styles.price, cl.dropInFeePhp === 0 && { color: "#10B981" }]}>
                  {cl.dropInFeePhp === 0 ? "Free Drop-In" : `₱${cl.dropInFeePhp} Entry`}
                </Text>
                <Text style={[styles.meta, { color: colors.textMuted }]}>{cl.memberCount} members</Text>
              </View>
            </View>
          </TouchableOpacity>
        );
      }}
    />
  );
}

const Gap = () => <View style={{ height: 12 }} />;

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 110 },
  card: { flexDirection: "row", borderRadius: 14, padding: 12, borderWidth: 1, minHeight: 92 },
  image: { width: 76, height: 76, borderRadius: 10 },
  avatarImage: { width: 76, height: 76, borderRadius: 38 },
  body: { flex: 1, marginLeft: 12, justifyContent: "space-between" },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 14, fontWeight: "800", flex: 1 },
  category: { fontSize: 11, marginTop: 1 },
  meta: { fontSize: 11 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  bottomRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  price: { color: "#10B981", fontSize: 12, fontWeight: "800" },
  badge: { backgroundColor: "rgba(16,185,129,0.15)", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeText: { color: "#10B981", fontSize: 9, fontWeight: "800" },
  coachTag: { backgroundColor: "rgba(59,130,246,0.15)", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  coachTagText: { color: "#60A5FA", fontSize: 9, fontWeight: "800" },
  clubTag: { backgroundColor: "rgba(245,158,11,0.15)", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  clubTagText: { color: "#FBBF24", fontSize: 9, fontWeight: "800" },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 32 },
  emptyTitle: { fontSize: 18, fontWeight: "800", marginBottom: 6 },
  emptySubtitle: { fontSize: 13, textAlign: "center", lineHeight: 18, marginBottom: 18 },
  emptyResetBtn: { backgroundColor: "#E11D48", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  emptyResetText: { color: "#FFF", fontSize: 13, fontWeight: "800" },
});
