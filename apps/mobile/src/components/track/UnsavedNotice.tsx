import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { CloudOff } from "lucide-react-native";
import { useTrackingSync } from "../../store/trackingSync";

/** Says plainly when something tracked has not reached the account yet, with a Retry. */
export function UnsavedNotice() {
  const { pending, retrying, lastMessage, retry } = useTrackingSync();
  if (pending.length === 0 || retrying) {
    return pending.length > 0 ? (
      <View style={styles.bar}>
        <ActivityIndicator size="small" color="#F59E0B" />
        <Text style={styles.text}>Saving to your account…</Text>
      </View>
    ) : null;
  }
  return (
    <View style={styles.bar} accessibilityRole="alert">
      <CloudOff size={14} color="#F59E0B" />
      <Text style={styles.text}>
        {pending.length === 1 ? "1 entry isn't saved yet." : `${pending.length} entries aren't saved yet.`}{" "}
        {lastMessage ?? ""}
      </Text>
      <TouchableOpacity onPress={() => void retry()} accessibilityRole="button" style={styles.retry}>
        <Text style={styles.retryText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "rgba(245, 158, 11, 0.12)",
  },
  text: { flex: 1, color: "#F59E0B", fontSize: 12, fontWeight: "600" },
  retry: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: "#F59E0B" },
  retryText: { color: "#09090B", fontSize: 12, fontWeight: "800" },
});
