import React from "react";
import { StyleSheet, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { CloudOff, WifiOff, type LucideIcon } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { EmptyState } from "../common/EmptyState";
import type { Loaded } from "../../hooks/useLoaded";

interface LoadedListProps<T> {
  state: Loaded<readonly T[]>;
  onRefresh: () => void;
  keyExtractor: (item: T) => string;
  renderItem: (item: T) => React.ReactElement;
  empty: { icon: LucideIcon; title: string; body: string };
  /** Shown above the rows, for example a primary action. */
  header?: React.ReactElement;
}

/** A list read from the backend, with its loading outline, its error and retry, and its empty state. */
export function LoadedList<T>({ state, onRefresh, keyExtractor, renderItem, empty, header }: LoadedListProps<T>) {
  const { colors } = useThemeStore();
  if (state.status === "loading") {
    return (
      <View style={styles.content} accessibilityLabel="Loading">
        {header}
        {[0, 1, 2].map((row) => (
          <View key={row} style={[styles.skeleton, { backgroundColor: colors.bgCardSecondary }]} />
        ))}
      </View>
    );
  }
  if (state.status === "error") {
    return (
      <View style={styles.content}>
        {header}
        <EmptyState
          icon={state.offline ? WifiOff : CloudOff}
          title={state.offline ? "You're offline" : "Couldn't load this"}
          body={state.message}
          actionLabel="Retry"
          onAction={onRefresh}
          compact
        />
      </View>
    );
  }
  return (
    <FlashList<T>
      data={state.data}
      keyExtractor={keyExtractor}
      renderItem={({ item }) => renderItem(item)}
      contentContainerStyle={styles.content}
      onRefresh={onRefresh}
      refreshing={state.refreshing}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyState icon={empty.icon} title={empty.title} body={empty.body} compact />}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 60 },
  skeleton: { height: 64, borderRadius: 14, marginBottom: 10, opacity: 0.6 },
});
