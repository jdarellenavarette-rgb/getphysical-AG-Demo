import { useMemo, useRef } from "react";
import { Animated, PanResponder, type GestureResponderEvent, type GestureResponderHandlers } from "react-native";

const MAX_SCALE = 4;
const DOUBLE_TAP_MS = 280;
const CLOSE_DISTANCE = 120;

const spread = (event: GestureResponderEvent): number => {
  const [a, b] = event.nativeEvent.touches;
  return a && b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0;
};

/**
 * Pinch to zoom a full-screen photo, double-tap to zoom in or back out, drag a zoomed photo around,
 * and swipe down to close it when it is not zoomed, as in Meta's photo viewer.
 */
export function usePinchZoom(onClose: () => void): {
  handlers: GestureResponderHandlers;
  style: { transform: ({ translateX: Animated.Value } | { translateY: Animated.Value } | { scale: Animated.Value })[] };
  reset: () => void;
} {
  const close = useRef(onClose);
  close.current = onClose;
  const scale = useRef(new Animated.Value(1)).current;
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const state = useRef({ scale: 1, x: 0, y: 0, startSpread: 0, startScale: 1, lastTap: 0 });

  const animateTo = (s: number, tx = 0, ty = 0) => {
    Object.assign(state.current, { scale: s, x: tx, y: ty });
    Animated.parallel([
      Animated.spring(scale, { toValue: s, useNativeDriver: false }),
      Animated.spring(x, { toValue: tx, useNativeDriver: false }),
      Animated.spring(y, { toValue: ty, useNativeDriver: false }),
    ]).start();
  };

  const handlers = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          const now = Date.now();
          const s = state.current;
          if (event.nativeEvent.touches.length < 2 && now - s.lastTap < DOUBLE_TAP_MS) {
            animateTo(s.scale > 1 ? 1 : 2);
            s.lastTap = 0;
          } else s.lastTap = now;
          s.startSpread = spread(event);
          s.startScale = s.scale;
        },
        onPanResponderMove: (event, g) => {
          const s = state.current;
          const fingers = spread(event);
          if (fingers > 0) {
            if (s.startSpread === 0) {
              s.startSpread = fingers;
              s.startScale = s.scale;
            }
            s.scale = Math.min(MAX_SCALE, Math.max(1, (s.startScale * fingers) / s.startSpread));
            scale.setValue(s.scale);
          } else if (s.scale > 1) {
            x.setValue(s.x + g.dx);
            y.setValue(s.y + g.dy);
          } else if (g.dy > 0) {
            y.setValue(g.dy);
          }
        },
        onPanResponderRelease: (_event, g) => {
          const s = state.current;
          s.startSpread = 0;
          if (s.scale > 1.05) {
            s.x += g.dx;
            s.y += g.dy;
            return;
          }
          if (g.dy > CLOSE_DISTANCE && Math.abs(g.dy) > Math.abs(g.dx)) close.current();
          animateTo(1);
        },
      }).panHandlers,
    // The animated values and state live for the component's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return {
    handlers,
    style: { transform: [{ translateX: x }, { translateY: y }, { scale }] },
    reset: () => animateTo(1),
  };
}
