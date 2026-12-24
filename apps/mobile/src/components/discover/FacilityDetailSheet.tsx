import React, { useState } from "react";
import { Animated, View, Text, TouchableOpacity, StyleSheet, Image, ScrollView } from "react-native";
import { Modal } from "../common/Modal";
import { X, MapPin, Star, ChevronRight } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import type { FacilityRow } from "sodia-core";
import { SheetBackdrop, SheetGrabber } from "../common/SheetParts";
import { useSwipeDownToClose } from "../../hooks/useDismissGestures";
import { useVenuePlans, type FacilityPassOption } from "../../hooks/useVenuePlans";
import { VenuePlansSection } from "./VenuePlansSection";
import { VenueClassesSection } from "./VenueClassesSection";
import { VenueProfileSection } from "./VenueProfileSection";
import { VenueBusyMeter } from "./VenueBusyMeter";
import { VenueCourtsSection } from "./VenueCourtsSection";
import { formatPhp } from "../../lib/passDisplay";
import { Avatar } from "../common/Avatar";
import { VenueContactRow } from "./VenueContactRow";
import { SATIN_INK, satin } from "../../theme/brand";

export type { FacilityPassOption };

interface FacilityDetailSheetProps {
  facility: FacilityRow | null;
  visible: boolean;
  onClose: () => void;
  onSelectPass: (option: FacilityPassOption, facility: FacilityRow) => void;
}

export function FacilityDetailSheet({ facility, visible, onClose, onSelectPass }: FacilityDetailSheetProps) {
  const { colors } = useThemeStore();
  const swipe = useSwipeDownToClose(() => onClose());
  const [selectedPassId, setSelectedPassId] = useState<string>("");
  const { plans, retry } = useVenuePlans(facility, visible);

  if (!visible || !facility) return null;

  const isGym = facility.registry === "A";
  const options = plans.status === "ready" ? plans.options : [];
  // No checkout bar while the venue can't take a payment in the app; the plans section says to pay at the desk.
  const canCheckOut = plans.status === "ready" && !plans.payAtDesk;
  const activePass = canCheckOut ? (options.find((p) => p.id === selectedPassId) ?? options[0] ?? null) : null;

  // The venue's own amenities and opening hours, not a generic list.
  const amenities: readonly string[] = Array.isArray(facility.amenities)
    ? facility.amenities.filter((item): item is string => typeof item === "string")
    : [];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <SheetBackdrop onPress={onClose} />
        <Animated.View
          style={[
            styles.sheetCard,
            { backgroundColor: colors.bgCard, borderColor: colors.borderColor },
            swipe.sheetStyle,
          ]}
        >
          <SheetGrabber panHandlers={swipe.panHandlers} />
          {/* HEADER IMAGE & CLOSE */}
          <View style={styles.heroContainer}>
            {(facility.cover_url ?? facility.cover_image) ? (
              <Image source={{ uri: facility.cover_url ?? facility.cover_image ?? "" }} style={styles.heroCover} />
            ) : (
              <View style={[styles.heroCover, styles.heroEmpty, { backgroundColor: colors.bgCardSecondary }]}>
                <MapPin size={28} color={colors.textMuted} />
              </View>
            )}
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={18} color="#FAFAFA" />
            </TouchableOpacity>
            <View style={styles.registryTag}>
              <Text style={styles.registryTagText}>
                {(facility.category ?? (isGym ? "Gym" : "Courts")).toUpperCase()}
              </Text>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            {/* FACILITY TITLE & OCCUPANCY */}
            <View style={styles.titleSection}>
              <View style={styles.nameRow}>
                {facility.logo_url ? <Avatar uri={facility.logo_url} name={facility.name} size={40} /> : null}
                <Text style={[styles.facName, { color: colors.textPrimary }]}>{facility.name}</Text>
                {facility.rating != null && (
                  <View style={[styles.ratingBadge, { backgroundColor: colors.accentMuted }]}>
                    <Star size={11} color={colors.accent} fill={colors.accent} />
                    <Text style={[styles.ratingText, { color: colors.accent }]}>
                      {facility.rating}
                      {facility.review_count != null ? ` (${facility.review_count})` : ""}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.locationRow}>
                <MapPin size={12} color={colors.textMuted} />
                <Text style={[styles.addressText, { color: colors.textSecondary }]}>
                  {facility.address}
                  {facility.distance ? ` • ${facility.distance}` : ""}
                </Text>
              </View>

              <VenueContactRow facility={facility} />
              {/* A coach has no door or opening hours to show. */}
              {facility.business_kind !== "COACH" && <VenueBusyMeter facility={facility} />}
            </View>

            {/* AMENITIES */}
            <View style={[styles.amenitiesSection, amenities.length === 0 && { display: "none" }]}>
              <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>Amenities</Text>
              <View style={styles.amenitiesRow}>
                {amenities.map((item) => (
                  <View
                    key={item}
                    style={[
                      styles.amenityChip,
                      { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor, borderWidth: 1 },
                    ]}
                  >
                    <Text style={[styles.amenityText, { color: colors.textPrimary }]}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>

            <VenueProfileSection facilityId={facility.id} visible={visible} />
            <VenueClassesSection facilityId={facility.id} visible={visible} />
            {facility.app_booking ? <VenueCourtsSection facilityId={facility.id} visible={visible} /> : null}

            <VenuePlansSection
              plans={plans}
              selectedId={activePass?.id ?? null}
              onSelect={setSelectedPassId}
              onRetry={retry}
            />
          </ScrollView>

          {/* CHECKOUT CTA BAR */}
          {activePass && (
            <View style={[styles.footerBar, { backgroundColor: colors.bgCard, borderTopColor: colors.borderColor }]}>
              <View>
                <Text style={[styles.footerLabel, { color: colors.textMuted }]}>Subtotal</Text>
                <Text style={[styles.footerPrice, { color: colors.textPrimary }]}>
                  {formatPhp(activePass.pricePhp)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  onClose();
                  onSelectPass(activePass, facility);
                }}
                style={styles.checkoutBtn}
              >
                <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
                <ChevronRight size={16} color={SATIN_INK} />
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" },
  sheetCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "88%",
    borderWidth: 1,
    overflow: "hidden",
  },
  heroContainer: { position: "relative", width: "100%", height: 160 },
  heroCover: { width: "100%", height: "100%", resizeMode: "cover" },
  heroEmpty: { alignItems: "center", justifyContent: "center" },
  closeBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  registryTag: {
    position: "absolute",
    bottom: 12,
    left: 16,
    backgroundColor: "rgba(9,9,11,0.85)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#27272A",
  },
  registryTagText: { color: "#FAFAFA", fontSize: 10, fontWeight: "700" },
  content: { padding: 18, paddingBottom: 24 },
  titleSection: { marginBottom: 18 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  facName: { fontSize: 20, fontWeight: "800", flex: 1, marginRight: 8 },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ratingText: { fontSize: 11, fontWeight: "700" },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 6 },
  addressText: { fontSize: 12 },
  amenitiesSection: { marginBottom: 20 },
  sectionHeader: { fontSize: 10, fontWeight: "700", marginBottom: 10 },
  amenitiesRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  amenityChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  amenityText: { fontSize: 11, fontWeight: "600" },
  footerBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderTopWidth: 1,
  },
  footerLabel: { fontSize: 11, fontWeight: "600" },
  footerPrice: { fontSize: 20, fontWeight: "800" },
  checkoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    ...satin,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  checkoutBtnText: { color: SATIN_INK, fontSize: 13, fontWeight: "700" },
});
