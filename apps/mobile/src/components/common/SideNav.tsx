import React from "react";
import { View, Text, TouchableOpacity, Image, StyleSheet } from "react-native";
import {
  Bell,
  Compass,
  CreditCard,
  Dumbbell,
  Home,
  MessageCircle,
  PlusSquare,
  Search,
  Settings,
  User,
  type LucideIcon,
} from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { useCrmMessagingStore } from "../../store/crmMessagingStore";
import type { MobileTab } from "./BottomBar";
import { satin } from "../../theme/brand";

export interface SideNavProps {
  currentTab: MobileTab;
  /** Icons only (a tablet), or icons with labels (a computer). */
  compact: boolean;
  hasUnseenActivity?: boolean;
  onSelectTab: (tab: MobileTab) => void;
  onOpenSearch: () => void;
  onOpenInbox: () => void;
  onOpenActivity: () => void;
  onPressCreate: () => void;
  onOpenSettings: () => void;
}

interface Item {
  label: string;
  Icon: LucideIcon;
  onPress: () => void;
  active?: boolean;
  dot?: boolean;
}

/** Icons that read well filled in, for the section you're on. */
const FILLED = new Set(["Home", "Profile"]);

/** On a tablet or computer, the app's sections down the left side, as on the big social apps. */
export function SideNav(props: SideNavProps) {
  const { colors } = useThemeStore();
  const unread = useCrmMessagingStore((state) => state.threads.some((t) => t.unreadCount > 0));
  const tab = (label: string, Icon: LucideIcon, id: MobileTab): Item => ({
    label,
    Icon,
    onPress: () => props.onSelectTab(id),
    active: props.currentTab === id,
  });
  const items: Item[] = [
    tab("Home", Home, "sodia"),
    { label: "Search", Icon: Search, onPress: props.onOpenSearch },
    tab("Venues", Compass, "discover"),
    { label: "Messages", Icon: MessageCircle, onPress: props.onOpenInbox, dot: unread },
    { label: "Notifications", Icon: Bell, onPress: props.onOpenActivity, dot: props.hasUnseenActivity },
    { label: "Create", Icon: PlusSquare, onPress: props.onPressCreate },
    tab("Track", Dumbbell, "track"),
    tab("Wallet", CreditCard, "cards"),
    tab("Profile", User, "profile"),
  ];

  const row = (item: Item) => (
    <TouchableOpacity
      key={item.label}
      onPress={item.onPress}
      style={[styles.item, props.compact && styles.itemCompact]}
      accessibilityRole={item.active === undefined ? "button" : "tab"}
      accessibilityLabel={item.label}
      accessibilityState={item.active === undefined ? undefined : { selected: item.active }}
    >
      <View>
        <item.Icon
          size={24}
          color={colors.textPrimary}
          fill={item.active && FILLED.has(item.label) ? colors.textPrimary : "none"}
          strokeWidth={item.active ? 2.25 : 1.75}
        />
        {item.dot ? <View style={[styles.dot, { borderColor: colors.bgHeader }]} /> : null}
      </View>
      {!props.compact && (
        <Text style={[styles.label, { color: colors.textPrimary }, item.active && styles.labelActive]}>
          {item.label}
        </Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View
      style={[
        styles.rail,
        props.compact ? styles.railCompact : styles.railWide,
        { backgroundColor: colors.bgHeader, borderRightColor: colors.borderColor },
      ]}
    >
      <TouchableOpacity
        onPress={() => props.onSelectTab("sodia")}
        style={[styles.brand, props.compact && styles.itemCompact]}
        accessibilityRole="button"
        accessibilityLabel="GetPhysical, go to home"
      >
        {props.compact ? (
          <Text style={[styles.monogram, { color: colors.textPrimary }]}>GP</Text>
        ) : (
          <Image
            source={require("../../../assets/brand/gp_wordmark.png")}
            style={[styles.wordmark, { tintColor: colors.textPrimary }]}
            resizeMode="contain"
          />
        )}
      </TouchableOpacity>
      <View style={styles.items}>{items.map(row)}</View>
      {row({ label: "Settings", Icon: Settings, onPress: props.onOpenSettings })}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { borderRightWidth: 1, paddingVertical: 20, paddingHorizontal: 12 },
  railWide: { width: 244 },
  railCompact: { width: 76, alignItems: "center" },
  brand: { height: 52, justifyContent: "center", paddingHorizontal: 12, marginBottom: 12 },
  wordmark: { width: 150, height: 28 },
  monogram: { fontSize: 22, fontWeight: "800", fontStyle: "italic", letterSpacing: -1 },
  items: { flex: 1, gap: 4 },
  item: { flexDirection: "row", alignItems: "center", gap: 16, borderRadius: 10, padding: 12 },
  itemCompact: { justifyContent: "center", paddingHorizontal: 12 },
  label: { fontSize: 16, fontWeight: "500" },
  labelActive: { fontWeight: "700" },
  dot: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    ...satin,
    borderWidth: 2,
  },
});
