import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Linking } from "react-native";
import { Globe, Mail, Phone, type LucideIcon } from "lucide-react-native";
import { displayLink, type FacilityRow } from "sodia-core";
import { useThemeStore } from "../../theme/theme";

/** Call, email or visit the website: only what the business has filled in. */
export function VenueContactRow({
  facility,
}: {
  facility: Pick<FacilityRow, "contact_phone" | "contact_email" | "website_url">;
}) {
  const { colors } = useThemeStore();
  const items: { label: string; Icon: LucideIcon; url: string; a11y: string }[] = [
    ...(facility.contact_phone
      ? [
          {
            label: "Call",
            Icon: Phone,
            url: `tel:${facility.contact_phone.replace(/[^0-9+]/g, "")}`,
            a11y: `Call ${facility.contact_phone}`,
          },
        ]
      : []),
    ...(facility.contact_email
      ? [
          {
            label: "Email",
            Icon: Mail,
            url: `mailto:${facility.contact_email}`,
            a11y: `Email ${facility.contact_email}`,
          },
        ]
      : []),
    ...(facility.website_url
      ? [{ label: displayLink(facility.website_url), Icon: Globe, url: facility.website_url, a11y: "Open website" }]
      : []),
  ];
  if (items.length === 0) return null;
  return (
    <View style={styles.row}>
      {items.map(({ label, Icon, url, a11y }) => (
        <TouchableOpacity
          key={url}
          onPress={() => void Linking.openURL(url)}
          style={[styles.chip, { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor }]}
          accessibilityRole="link"
          accessibilityLabel={a11y}
        >
          <Icon size={14} color={colors.textPrimary} />
          <Text style={[styles.text, { color: colors.textPrimary }]} numberOfLines={1}>
            {label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    maxWidth: 220,
  },
  text: { fontSize: 13, fontWeight: "600" },
});
