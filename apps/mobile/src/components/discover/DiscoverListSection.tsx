import React from "react";
import { View, Text, TouchableOpacity, Image, StyleSheet } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useThemeStore } from "../../theme/theme";
import type { FacilityRow } from "sodia-core";
import type { UserCoordinates } from "../../services/locationService";
import { venueDistanceLabel, venueOccupancyLabel, venuePriceLabel } from "../../lib/venueDisplay";
import { SATIN_INK, satin } from "../../theme/brand";
import { Refreshable } from "../common/Refreshable";

interface DiscoverListSectionProps {
  facilities: readonly FacilityRow[];
  userCoords: UserCoordinates;
  onSelectFacility: (fac: FacilityRow) => void;
  onResetFilters: () => void;
  /** Pull down to load the venues again. */
  onRefresh: () => Promise<unknown>;
}

export function DiscoverListSection({
  facilities,
  userCoords,
  onSelectFacility,
  onResetFilters,
  onRefresh,
}: DiscoverListSectionProps) {
  const { colors } = useThemeStore();

  if (facilities.length === 0) {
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

  return (
    <Refreshable onRefresh={onRefresh}>
      <FlashList
        data={facilities}
        keyExtractor={(fac) => fac.id}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={Gap}
        renderItem={({ item: fac }) => {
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
                  <Text style={[styles.price, { color: colors.textPrimary }]}>{venuePriceLabel(fac)}</Text>
                  {occupancy ? (
                    <View style={[styles.badge, { backgroundColor: colors.bgCardSecondary }]}>
                      <Text style={[styles.badgeText, { color: colors.textMuted }]}>{occupancy} Inside</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </Refreshable>
  );
}

const Gap = () => <View style={{ height: 12 }} />;

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 110 },
  card: { flexDirection: "row", borderRadius: 14, padding: 12, borderWidth: 1, minHeight: 92 },
  image: { width: 76, height: 76, borderRadius: 10 },
  body: { flex: 1, marginLeft: 12, justifyContent: "space-between" },
  title: { fontSize: 14, fontWeight: "700", flex: 1 },
  category: { fontSize: 11, marginTop: 1 },
  meta: { fontSize: 11 },
  bottomRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  price: { fontSize: 12, fontWeight: "700" },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeText: { fontSize: 9, fontWeight: "700" },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 32 },
  emptyTitle: { fontSize: 18, fontWeight: "700", marginBottom: 6 },
  emptySubtitle: { fontSize: 13, textAlign: "center", lineHeight: 18, marginBottom: 18 },
  emptyResetBtn: { ...satin, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  emptyResetText: { color: SATIN_INK, fontSize: 13, fontWeight: "700" },
});
