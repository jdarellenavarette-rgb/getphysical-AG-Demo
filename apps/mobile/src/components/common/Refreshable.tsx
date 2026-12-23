import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Platform,
  RefreshControl,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useThemeStore } from "../../theme/theme";
import { haptics } from "../../lib/haptics";

interface ScrollChildProps {
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onTouchStart?: (event: GestureResponderEvent) => void;
  onTouchMove?: (event: GestureResponderEvent) => void;
  onTouchEnd?: (event: GestureResponderEvent) => void;
  refreshControl?: React.ReactElement;
  scrollEventThrottle?: number;
}

const PULL_MAX = 96;
const PULL_TRIGGER = 64;
const HOLD = 52;
/** Where the finger is: browsers report it on the event's list of touches, phones on the event. */
const fingerY = (event: GestureResponderEvent): number =>
  event.nativeEvent.touches?.[0]?.pageY ?? event.nativeEvent.pageY;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Pull down at the top of a list to refresh it, as in Meta's apps. A phone build uses the system
 * spinner; the web app, where browsers give scroll views none, draws one that follows the finger.
 * Wrap one scroll view (ScrollView or FlashList); its own scroll and touch handlers still run.
 */
export function Refreshable({
  onRefresh,
  children,
}: {
  onRefresh: () => Promise<unknown> | void;
  children: React.ReactElement<ScrollChildProps>;
}) {
  const { colors } = useThemeStore();
  const [refreshing, setRefreshing] = useState(false);
  const pull = useRef(new Animated.Value(0)).current;
  const scrollY = useRef(0);
  const startY = useRef<number | null>(null);
  const distance = useRef(0);
  const own = children.props;

  const run = async () => {
    setRefreshing(true);
    haptics.tap();
    const web = Platform.OS === "web";
    if (web) Animated.timing(pull, { toValue: HOLD, duration: 150, useNativeDriver: false }).start();
    try {
      await Promise.all([onRefresh(), pause(600)]);
    } finally {
      setRefreshing(false);
      if (web) Animated.timing(pull, { toValue: 0, duration: 200, useNativeDriver: false }).start();
    }
  };

  if (Platform.OS !== "web") {
    return React.cloneElement(children, {
      refreshControl: (
        <RefreshControl refreshing={refreshing} onRefresh={() => void run()} tintColor={colors.textMuted} />
      ),
    });
  }

  const scroll = React.cloneElement(children, {
    scrollEventThrottle: own.scrollEventThrottle ?? 16,
    onScroll: (event) => {
      scrollY.current = event.nativeEvent.contentOffset.y;
      own.onScroll?.(event);
    },
    onTouchStart: (event) => {
      startY.current = scrollY.current <= 0 && !refreshing ? fingerY(event) : null;
      distance.current = 0;
      own.onTouchStart?.(event);
    },
    onTouchMove: (event) => {
      if (startY.current !== null) {
        const dy = fingerY(event) - startY.current;
        distance.current = dy > 0 && scrollY.current <= 0 ? Math.min(dy * 0.5, PULL_MAX) : 0;
        pull.setValue(distance.current);
      }
      own.onTouchMove?.(event);
    },
    onTouchEnd: (event) => {
      if (startY.current !== null) {
        if (distance.current >= PULL_TRIGGER) void run();
        else Animated.timing(pull, { toValue: 0, duration: 180, useNativeDriver: false }).start();
      }
      startY.current = null;
      own.onTouchEnd?.(event);
    },
  });

  return (
    <View style={styles.frame}>
      {scroll}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.bubble,
          {
            backgroundColor: colors.bgCard,
            borderColor: colors.borderColor,
            opacity: pull.interpolate({ inputRange: [0, 24, PULL_TRIGGER], outputRange: [0, 0.6, 1] }),
            transform: [
              { translateY: pull },
              { rotate: pull.interpolate({ inputRange: [0, PULL_MAX], outputRange: ["0deg", "270deg"] }) },
            ],
          },
        ]}
        accessibilityLabel={refreshing ? "Refreshing" : undefined}
      >
        <ActivityIndicator size="small" color={colors.textPrimary} animating />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  bubble: {
    position: "absolute",
    top: -40,
    alignSelf: "center",
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.18)",
  },
});
