import React, { type ReactNode } from "react";
import { View, StyleSheet } from "react-native";
import { useThemeStore } from "../../theme/theme";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { HeaderBar } from "./HeaderBar";
import { BottomBar, type MobileTab } from "./BottomBar";
import { SideNav } from "./SideNav";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";

interface AppFrameProps {
  currentTab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
  hasUnseenActivity: boolean;
  onOpenMenu: () => void;
  onOpenSettings: () => void;
  onOpenActivity: () => void;
  onOpenInbox: () => void;
  onOpenSearch: () => void;
  onPressCreate: () => void;
  children: ReactNode;
}

/** How wide each section reads best: the feed as one column, the venue map wider. */
const CONTENT_WIDTH: Record<MobileTab, number> = {
  sodia: 630,
  discover: 1040,
  track: 760,
  cards: 760,
  profile: 935,
};

/**
 * A phone gets the header on top and the tab bar at the bottom. A tablet or computer gets the
 * sections down the left side and the content in a centred column, like the big social apps.
 */
export function AppFrame({ currentTab, onSelectTab, children, ...actions }: AppFrameProps) {
  const breakpoint = useBreakpoint();
  const { colors } = useThemeStore();
  // On a phone, swipe right from the left edge to open the menu, as in Facebook.
  const edgeOpen = useEdgeSwipeBack(() => actions.onOpenMenu?.());

  if (breakpoint === "phone") {
    return (
      <>
        <HeaderBar
          onOpenMenu={actions.onOpenMenu}
          onOpenActivity={actions.onOpenActivity}
          hasUnseenActivity={actions.hasUnseenActivity}
          onOpenInbox={actions.onOpenInbox}
          onOpenSearch={actions.onOpenSearch}
          onPressLogo={() => onSelectTab("sodia")}
        />
        <View {...edgeOpen} style={styles.content}>
          {children}
        </View>
        <BottomBar currentTab={currentTab} onSelectTab={onSelectTab} onPressCreate={actions.onPressCreate} />
      </>
    );
  }

  return (
    <View style={styles.row}>
      <SideNav
        currentTab={currentTab}
        compact={breakpoint === "tablet"}
        hasUnseenActivity={actions.hasUnseenActivity}
        onSelectTab={onSelectTab}
        onOpenSearch={actions.onOpenSearch}
        onOpenInbox={actions.onOpenInbox}
        onOpenActivity={actions.onOpenActivity}
        onPressCreate={actions.onPressCreate}
        onOpenSettings={actions.onOpenSettings}
      />
      <View style={[styles.main, { backgroundColor: colors.bgScreen }]}>
        <View style={[styles.column, { maxWidth: CONTENT_WIDTH[currentTab] }]}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  row: { flex: 1, flexDirection: "row" },
  main: { flex: 1, alignItems: "center" },
  column: { flex: 1, width: "100%" },
});
