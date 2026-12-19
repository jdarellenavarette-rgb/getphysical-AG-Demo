import React, { type ReactNode } from "react";
import { View, StyleSheet } from "react-native";

/** Keeps a form screen (sign-in, profile setup, terms) phone-width in the middle of a wide window. */
export function NarrowColumn({ children }: { children: ReactNode }) {
  return (
    <View style={styles.surround}>
      <View style={styles.column}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  surround: { flex: 1, alignItems: "center", backgroundColor: "#09090B" },
  column: { flex: 1, width: "100%", maxWidth: 480 },
});
