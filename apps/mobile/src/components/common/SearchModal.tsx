import React, { useMemo, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Image, ActivityIndicator, StyleSheet } from "react-native";
import { Modal } from "./Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Search, X, MapPin } from "../../theme/icons";
import { FlashList } from "@shopify/flash-list";
import type { FacilityRow, PersonResult } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { useDiscoverVenues } from "../../hooks/useDiscoverVenues";
import { usePeopleSearch } from "../../hooks/usePeopleSearch";
import { PersonRow } from "./PersonRow";
import { RecentSearches } from "./RecentSearches";
import { useRecentSearches } from "../../store/recentSearchStore";

interface SearchModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenPerson: (person: PersonResult) => void;
  onOpenPlace: (facility: FacilityRow) => void;
}

type Item =
  | { kind: "header"; title: string }
  | { kind: "note"; text: string; retry?: () => void }
  | { kind: "loading" }
  | { kind: "person"; person: PersonResult }
  | { kind: "place"; facility: FacilityRow };

/** Search everything from the top bar: people, and gyms, studios, coaches and clubs. */
export function SearchModal({ visible, onClose, onOpenPerson, onOpenPlace }: SearchModalProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeStore();
  const [query, setQuery] = useState("");
  const people = usePeopleSearch(query, visible);
  const { venues } = useDiscoverVenues();
  const q = query.trim().toLowerCase();

  const places = useMemo(
    () =>
      q.length < 2
        ? []
        : venues.filter((f) => `${f.name} ${f.category} ${f.address ?? ""}`.toLowerCase().includes(q)).slice(0, 20),
    [venues, q],
  );

  const items: Item[] = [];
  if (q.length >= 2) {
    items.push({ kind: "header", title: "People" });
    if (people.status === "loading" || people.status === "idle") items.push({ kind: "loading" });
    else if (people.status === "results" && people.people.length === 0)
      items.push({ kind: "note", text: `No one called "${query.trim()}".` });
    else if (people.status === "results")
      items.push(...people.people.map((person) => ({ kind: "person" as const, person })));
    else
      items.push({
        kind: "note",
        text: people.message,
        retry: people.status === "signed_out" ? undefined : people.retry,
      });
    items.push({ kind: "header", title: "Places" });
    if (places.length === 0) items.push({ kind: "note", text: "No gyms, studios, coaches or clubs match." });
    else items.push(...places.map((facility) => ({ kind: "place" as const, facility })));
  }

  // What you open from search is kept as a recent search, on this phone.
  const openPerson = (person: PersonResult) => {
    useRecentSearches.getState().addPerson(person);
    onOpenPerson(person);
  };
  const openPlace = (f: FacilityRow) => {
    useRecentSearches.getState().addPlace({ id: f.id, name: f.name, image: f.cover_image ?? f.cover_url ?? null });
    onOpenPlace(f);
  };

  const close = () => {
    setQuery("");
    onClose();
  };

  const render = (item: Item) => {
    switch (item.kind) {
      case "header":
        return <Text style={[styles.header, { color: colors.textMuted }]}>{item.title.toUpperCase()}</Text>;
      case "loading":
        return <ActivityIndicator style={styles.loading} color={colors.textMuted} />;
      case "note":
        return (
          <View style={styles.note}>
            <Text style={[styles.noteText, { color: colors.textMuted }]}>{item.text}</Text>
            {item.retry && (
              <TouchableOpacity onPress={item.retry} accessibilityRole="button">
                <Text style={[styles.retry, { color: colors.accent }]}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      case "person":
        return <PersonRow person={item.person} onOpen={openPerson} />;
      case "place": {
        const f = item.facility;
        const cover = f.cover_image ?? f.cover_url;
        return (
          <TouchableOpacity onPress={() => openPlace(f)} style={styles.place} accessibilityRole="button">
            {cover ? (
              <Image source={{ uri: cover }} style={styles.placeImage} />
            ) : (
              <View style={[styles.placeImage, { backgroundColor: colors.bgCardSecondary }]} />
            )}
            <View style={styles.placeBody}>
              <Text style={[styles.placeName, { color: colors.textPrimary }]} numberOfLines={1}>
                {f.name}
              </Text>
              <View style={styles.placeMeta}>
                <MapPin size={11} color={colors.textMuted} />
                <Text style={[styles.placeSub, { color: colors.textMuted }]} numberOfLines={1}>
                  {[f.category, f.address].filter(Boolean).join(" • ")}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        );
      }
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <View style={[styles.container, { backgroundColor: colors.bgScreen, paddingTop: insets.top }]}>
        <View style={[styles.bar, { borderBottomColor: colors.borderColor }]}>
          <TouchableOpacity
            onPress={close}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Close search"
          >
            <ArrowLeft size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={[styles.inputWrap, { backgroundColor: colors.bgInput }]}>
            <Search size={16} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search people and places"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.textPrimary }]}
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Search people and places"
            />
            {query.length > 0 && (
              <TouchableOpacity
                onPress={() => setQuery("")}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <X size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>
        {q.length < 2 ? (
          <RecentSearches
            onOpenPerson={openPerson}
            onOpenPlace={(id) => {
              const place = venues.find((f) => f.id === id);
              if (place) openPlace(place);
            }}
          />
        ) : (
          <FlashList
            data={items}
            keyboardShouldPersistTaps="handled"
            getItemType={(item) => item.kind}
            keyExtractor={(item, index) =>
              item.kind === "person"
                ? item.person.id
                : item.kind === "place"
                  ? item.facility.id
                  : `${item.kind}${index}`
            }
            renderItem={({ item }) => render(item)}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  inputWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 40,
  },
  input: { flex: 1, fontSize: 15 },
  header: {
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 6,
  },
  loading: { paddingVertical: 14 },
  note: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  noteText: { fontSize: 13, flexShrink: 1 },
  retry: { fontSize: 13, fontWeight: "700" },
  place: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  placeImage: { width: 44, height: 44, borderRadius: 8 },
  placeBody: { flex: 1 },
  placeName: { fontSize: 14, fontWeight: "700" },
  placeMeta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  placeSub: { fontSize: 12, flexShrink: 1 },
});
