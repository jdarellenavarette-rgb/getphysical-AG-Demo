import React from "react";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { splitLinks } from "sodia-core";
import { Link2 } from "../../theme/icons";

/** The site a link goes to: its name and the page's address, without "https://" and "www.". */
export function describeLink(url: string): { site: string; page: string } | null {
  try {
    const parsed = new URL(url);
    const site = parsed.hostname.replace(/^www\./, "");
    const page = `${parsed.pathname === "/" ? "" : parsed.pathname}${parsed.search}`;
    return { site, page: page.length > 48 ? `${page.slice(0, 47)}…` : page };
  } catch {
    return null;
  }
}

/** Under a message with a link: a card for the first link's site, tapped to open it. */
export function LinkCard({ text, light }: { text: string; light: boolean }) {
  const url = splitLinks(text).find((part) => part.url)?.url;
  const link = url ? describeLink(url) : null;
  if (!url || !link) return null;
  const ink = light ? "#FFFFFF" : "#18181B";
  return (
    <TouchableOpacity
      onPress={() => void Linking.openURL(url)}
      style={[styles.card, { backgroundColor: light ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.05)" }]}
      accessibilityRole="link"
      accessibilityLabel={`Open ${link.site}`}
    >
      <View style={[styles.icon, { backgroundColor: light ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.06)" }]}>
        <Link2 size={16} color={ink} />
      </View>
      <View style={styles.meta}>
        <Text style={[styles.site, { color: ink }]} numberOfLines={1}>
          {link.site}
        </Text>
        {link.page ? (
          <Text style={[styles.page, { color: ink }]} numberOfLines={1}>
            {link.page}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 10, padding: 8, marginTop: 6 },
  icon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  meta: { flexShrink: 1 },
  site: { fontSize: 13, fontWeight: "700" },
  page: { fontSize: 12, opacity: 0.75, marginTop: 1 },
});
