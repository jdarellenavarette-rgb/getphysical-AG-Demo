import React from "react";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Square, SquareCheck } from "../../theme/icons";
import { LEGAL_LINKS } from "../../lib/appLinks";
import { AUTH_ACCENT } from "./auth.styles";

interface TermsCheckboxProps {
  value: boolean;
  onChange: (accepted: boolean) => void;
  error?: string;
}

/** "I agree to the Terms of Service and Privacy Notice", with both documents a tap away. */
export function TermsCheckbox({ value, onChange, error }: TermsCheckboxProps) {
  const Icon = value ? SquareCheck : Square;
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <TouchableOpacity
          onPress={() => onChange(!value)}
          style={styles.box}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: value }}
          accessibilityLabel="I agree to the Terms of Service and Privacy Notice"
        >
          <Icon size={22} color={value ? AUTH_ACCENT : error ? "#F87171" : "#A1A1AA"} />
        </TouchableOpacity>
        <Text style={styles.text}>
          I agree to the{" "}
          <Text style={styles.link} onPress={() => void Linking.openURL(LEGAL_LINKS.terms)} accessibilityRole="link">
            Terms of Service
          </Text>{" "}
          and{" "}
          <Text style={styles.link} onPress={() => void Linking.openURL(LEGAL_LINKS.privacy)} accessibilityRole="link">
            Privacy Notice
          </Text>
          .
        </Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  box: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center", marginLeft: -11 },
  text: { color: "#D4D4D8", fontSize: 14, lineHeight: 20, flex: 1 },
  link: { color: "#FFFFFF", fontWeight: "600", textDecorationLine: "underline" },
  error: { color: "#F87171", fontSize: 12, marginTop: 2 },
});
