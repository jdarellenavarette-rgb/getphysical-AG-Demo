import React, { useState, useEffect, useMemo } from "react";
import { View, TextInput, TouchableOpacity } from "react-native";
import { Search, X, Map as MapIcon, List, SlidersHorizontal, CalendarDays } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import type { FacilityRow } from "sodia-core";
import { styles } from "./DiscoverView.styles";
import { DiscoverMapCanvas } from "./DiscoverMapCanvas";
import { DiscoverFilterBar } from "./DiscoverFilterBar";
import { DiscoverFilterModal } from "./DiscoverFilterModal";
import { DiscoverListSection } from "./DiscoverListSection";
import { DiscoverPeopleList } from "./DiscoverPeopleList";
import { DiscoverCarousel } from "./DiscoverCarousel";
import { DiscoverLoadState } from "./DiscoverLoadState";
import { FacilityDetailSheet, type FacilityPassOption } from "./FacilityDetailSheet";
import { EventsModal } from "./EventsModal";
import { type DiscoverFilterState, INITIAL_DISCOVER_FILTERS } from "../../data/discoverData";
import { filterDiscoverItems } from "../../data/discoverFilterHelper";
import { useDiscoverVenues } from "../../hooks/useDiscoverVenues";
import { requestAndFetchUserLocation, DEFAULT_BGC_COORDS, type UserCoordinates } from "../../services/locationService";

export interface CheckoutRequest {
  id: string;
  /** The venue plan being bought (`facility_products.id`). */
  productId?: string;
  title: string;
  subtitle: string;
  facilityId: string;
  facilityName: string;
  baseAmountPhp: number;
  billingKind: "one_time_pass" | "recurring_subscription";
  splitNote?: string;
}

/** What the checkout sheet needs to sell one of a venue's plans. */
export function toCheckoutRequest(option: FacilityPassOption, venue: FacilityRow): CheckoutRequest {
  return {
    id: option.id,
    productId: option.productId,
    title: `${option.title} • ${venue.name}`,
    subtitle: option.subtitle,
    facilityId: venue.id,
    facilityName: venue.name,
    baseAmountPhp: option.pricePhp,
    billingKind: option.billingKind,
    splitNote: option.splitNote,
  };
}

interface DiscoverViewProps {
  onSelectFacility?: (facility: FacilityRow) => void;
  onCheckoutItem?: (item: CheckoutRequest) => void;
}

export function DiscoverView({ onCheckoutItem }: DiscoverViewProps) {
  const { colors } = useThemeStore();
  const { venues, status, error, retry, refresh } = useDiscoverVenues();
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<DiscoverFilterState>(INITIAL_DISCOVER_FILTERS);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  // How tall the search bar and chips are where they float over the full-screen map.
  const [overlayHeight, setOverlayHeight] = useState(0);
  const [isEventsOpen, setIsEventsOpen] = useState(false);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null);
  const [selectedDetailFacility, setSelectedDetailFacility] = useState<FacilityRow | null>(null);
  const [userCoords, setUserCoords] = useState<UserCoordinates>(DEFAULT_BGC_COORDS);

  useEffect(() => {
    let active = true;
    requestAndFetchUserLocation().then((loc) => {
      if (active) setUserCoords(loc);
    });
    return () => {
      active = false;
    };
  }, []);

  // Gyms, studios, clubs and coaches are all businesses on GetPhysical, listed the same way.
  const { filteredFacilities } = useMemo(
    () => filterDiscoverItems(venues, searchQuery, filters),
    [venues, searchQuery, filters],
  );
  // Only venues with a map position get a pin.
  const mappedFacilities = useMemo(
    () => filteredFacilities.filter((f) => f.lat != null && f.lng != null),
    [filteredFacilities],
  );

  const hasActiveFilters =
    filters.category !== "All" || filters.sport !== "All" || filters.priceRange !== "all" || filters.openNowOnly;
  const totalCount = filteredFacilities.length;
  const openVenue = (fac: FacilityRow) => {
    setSelectedFacilityId(fac.id);
    setSelectedDetailFacility(fac);
  };

  const showMap = filters.category !== "People" && status === "ready" && viewMode === "map";

  return (
    <View style={[styles.container, { backgroundColor: colors.bgScreen }]}>
      {/* Grab-style: the map fills the screen, with the search bar and chips floating over it. */}
      {showMap && (
        <View style={styles.mapViewport}>
          <DiscoverMapCanvas
            facilities={mappedFacilities}
            selectedId={selectedFacilityId}
            userCoords={userCoords}
            onSelectPin={(id) => {
              const fac = venues.find((f) => f.id === id);
              if (fac) openVenue(fac);
            }}
            onRefreshLocation={() => requestAndFetchUserLocation().then(setUserCoords)}
            topInset={overlayHeight}
          />
          <DiscoverCarousel
            facilities={filteredFacilities}
            selectedId={selectedFacilityId}
            userCoords={userCoords}
            onSelect={openVenue}
          />
        </View>
      )}

      <View
        style={showMap ? styles.overlayHeader : undefined}
        onLayout={(event) => setOverlayHeight(event.nativeEvent.layout.height)}
      >
        {/* 1. FLOATING SEARCH HEADER */}
        <View style={styles.searchHeader}>
          <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
            <Search size={16} color={colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: colors.textPrimary }]}
              placeholder={
                filters.category === "People"
                  ? "Search people by name or @username"
                  : "Search Gyms, Pilates, Courts, Clubs..."
              }
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <X size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            onPress={() => setIsFilterModalOpen(true)}
            style={[
              styles.filterTriggerBtn,
              { backgroundColor: colors.bgCard, borderColor: hasActiveFilters ? colors.accent : colors.borderColor },
            ]}
          >
            <SlidersHorizontal size={18} color={hasActiveFilters ? colors.accent : colors.textPrimary} />
            {hasActiveFilters && <View style={styles.filterBadgeDot} />}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setIsEventsOpen(true)}
            style={[styles.viewToggleBtn, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
            accessibilityRole="button"
            accessibilityLabel="Events"
          >
            <CalendarDays size={18} color={colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setViewMode(viewMode === "map" ? "list" : "map")}
            style={[styles.viewToggleBtn, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
          >
            {viewMode === "map" ? (
              <List size={18} color={colors.textPrimary} />
            ) : (
              <MapIcon size={18} color={colors.textPrimary} />
            )}
          </TouchableOpacity>
        </View>

        {/* 2. CATEGORY & SPORT FILTER BAR */}
        <DiscoverFilterBar
          selectedCategory={filters.category}
          onSelectCategory={(cat) => setFilters((prev) => ({ ...prev, category: cat, sport: "All" }))}
          selectedSport={filters.sport}
          onSelectSport={(sp) => setFilters((prev) => ({ ...prev, sport: sp }))}
        />
      </View>

      {/* 3. PEOPLE; OR LOADING / ERROR / NO VENUES, THEN MAP OR LIST */}
      {filters.category === "People" ? (
        <DiscoverPeopleList query={searchQuery} />
      ) : status !== "ready" ? (
        <DiscoverLoadState status={status} error={error} onRetry={retry} />
      ) : showMap ? null : (
        <DiscoverListSection
          facilities={filteredFacilities}
          userCoords={userCoords}
          onSelectFacility={setSelectedDetailFacility}
          onResetFilters={() => setFilters(INITIAL_DISCOVER_FILTERS)}
          onRefresh={refresh}
        />
      )}

      <DiscoverFilterModal
        visible={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        filters={filters}
        onApplyFilters={setFilters}
        totalResultsCount={totalCount}
      />

      <FacilityDetailSheet
        facility={selectedDetailFacility}
        visible={!!selectedDetailFacility}
        onClose={() => setSelectedDetailFacility(null)}
        onSelectPass={(passOpt, fac) => {
          setSelectedDetailFacility(null);
          onCheckoutItem?.(toCheckoutRequest(passOpt, fac));
        }}
      />

      <EventsModal visible={isEventsOpen} onClose={() => setIsEventsOpen(false)} />
    </View>
  );
}
