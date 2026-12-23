import React from "react";
import { Animated, View, Text, TouchableOpacity, ScrollView } from "react-native";
import { Modal } from "../common/Modal";
import { X, Check, SlidersHorizontal, RotateCcw } from "../../theme/icons";
import { SATIN_INK, satin } from "../../theme/brand";
import { useThemeStore } from "../../theme/theme";
import type { DiscoverCategory, DiscoverFilterState } from "../../data/discoverData";
import { SheetBackdrop, SheetGrabber } from "../common/SheetParts";
import { useSwipeDownToClose } from "../../hooks/useDismissGestures";
import { styles } from "./DiscoverFilterModal.styles";

interface DiscoverFilterModalProps {
  visible: boolean;
  onClose: () => void;
  filters: DiscoverFilterState;
  onApplyFilters: (filters: DiscoverFilterState) => void;
  totalResultsCount: number;
}

const CATEGORIES: DiscoverCategory[] = [
  "All",
  "Gyms",
  "Pilates Studios",
  "Sports Facilities",
  "Coaches",
  "Community Clubs",
];

const SPORTS_LIST = [
  "All",
  "Pickleball",
  "Basketball",
  "Tennis",
  "Badminton",
  "Swimming",
  "Climbing",
  "Football",
  "Running",
  "Cycling",
  "Boxing",
  "Reformer",
];

const PRICE_TIERS = [
  { id: "all", label: "Any Price" },
  { id: "under_300", label: "Under ₱300" },
  { id: "300_600", label: "₱300 - ₱600" },
  { id: "above_600", label: "₱600+" },
] as const;

export function DiscoverFilterModal({
  visible,
  onClose,
  filters,
  onApplyFilters,
  totalResultsCount,
}: DiscoverFilterModalProps) {
  const { colors } = useThemeStore();
  const swipe = useSwipeDownToClose(() => onClose());
  const [draft, setDraft] = React.useState<DiscoverFilterState>(filters);

  React.useEffect(() => {
    if (visible) setDraft(filters);
  }, [visible, filters]);

  const handleReset = () => {
    setDraft({ category: "All", sport: "All", priceRange: "all", openNowOnly: false });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <SheetBackdrop onPress={onClose} />
        <Animated.View
          style={[styles.sheet, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }, swipe.sheetStyle]}
        >
          <SheetGrabber panHandlers={swipe.panHandlers} />
          {/* HEADER */}
          <View style={[styles.header, { borderBottomColor: colors.borderColor }]}>
            <View style={styles.headerLeft}>
              <SlidersHorizontal size={18} color="#D0007A" />
              <Text style={[styles.title, { color: colors.textPrimary }]}>Filters</Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <X size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            {/* 1. VENUE CATEGORY */}
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Venue & entity type</Text>
            <View style={styles.chipGrid}>
              {CATEGORIES.map((cat) => {
                const active = draft.category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setDraft((d) => ({ ...d, category: cat }))}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? "#D0007A" : colors.bgCardSecondary,
                        borderColor: active ? "#D0007A" : colors.borderColor,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? "#FFF" : colors.textPrimary }]}>{cat}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 2. SPORT / ACTIVITY */}
            <Text style={[styles.sectionTitle, { color: colors.textMuted, marginTop: 14 }]}>Sport & discipline</Text>
            <View style={styles.chipGrid}>
              {SPORTS_LIST.map((sp) => {
                const active = draft.sport === sp;
                return (
                  <TouchableOpacity
                    key={sp}
                    onPress={() => setDraft((d) => ({ ...d, sport: sp }))}
                    style={[
                      styles.chip,
                      active
                        ? { ...satin, borderColor: "transparent" }
                        : { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? SATIN_INK : colors.textPrimary }]}>{sp}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 3. PRICE RANGE */}
            <Text style={[styles.sectionTitle, { color: colors.textMuted, marginTop: 14 }]}>Pass / court price</Text>
            <View style={styles.chipGrid}>
              {PRICE_TIERS.map((tier) => {
                const active = draft.priceRange === tier.id;
                return (
                  <TouchableOpacity
                    key={tier.id}
                    onPress={() => setDraft((d) => ({ ...d, priceRange: tier.id }))}
                    style={[
                      styles.chip,
                      active
                        ? { ...satin, borderColor: "transparent" }
                        : { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? SATIN_INK : colors.textPrimary }]}>
                      {tier.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 4. OPEN NOW TOGGLE */}
            <TouchableOpacity
              onPress={() => setDraft((d) => ({ ...d, openNowOnly: !d.openNowOnly }))}
              style={[styles.toggleRow, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
            >
              <Text style={[styles.toggleText, { color: colors.textPrimary }]}>Open Now Only</Text>
              <View
                style={[styles.checkbox, draft.openNowOnly && { backgroundColor: "#10B981", borderColor: "#10B981" }]}
              >
                {draft.openNowOnly && <Check size={14} color="#FFF" />}
              </View>
            </TouchableOpacity>
          </ScrollView>

          {/* FOOTER ACTIONS */}
          <View style={[styles.footer, { borderTopColor: colors.borderColor }]}>
            <TouchableOpacity onPress={handleReset} style={[styles.resetBtn, { borderColor: colors.borderColor }]}>
              <RotateCcw size={14} color={colors.textSecondary} />
              <Text style={[styles.resetText, { color: colors.textSecondary }]}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                onApplyFilters(draft);
                onClose();
              }}
              style={styles.applyBtn}
            >
              <Text style={styles.applyText}>Show {totalResultsCount} Results</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
