import React, { useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { PRISM } from "../../theme/brand";
import { useMotionAllowed } from "./useMotionAllowed";

export interface LiquidMetalProps {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  /** 0 is pure chrome; 1 is fully prism-coloured. */
  tint?: number;
  /** Set false when the surface is off-screen (another tab), so it stops drawing. */
  active?: boolean;
}

/** The still look, used before the metal loads, with motion off, or on a phone too slow for it. */
export const stillMetal: ViewStyle = {
  backgroundColor: "#2A2840",
  backgroundImage:
    "linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,0.25) 100%), " +
    `linear-gradient(115deg, ${PRISM[0]} 0%, ${PRISM[1]} 30%, #3A3F4C 50%, ${PRISM[3]} 72%, ${PRISM[4]} 100%)`,
};

export type CanvasRenderer = (props: {
  width: number;
  height: number;
  tint: number;
  still: boolean;
  onSlow: () => void;
}) => React.ReactNode;

/** A surface of liquid metal behind its children. The canvas is drawn by `renderCanvas` once sized. */
export function LiquidMetalFrame({
  style,
  children,
  tint = 0.85,
  active = true,
  renderCanvas,
}: LiquidMetalProps & { renderCanvas: CanvasRenderer }) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [slow, setSlow] = useState(false);
  const motion = useMotionAllowed();
  return (
    <View
      style={[style, stillMetal, { overflow: "hidden" }]}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      <View style={styles.canvas} pointerEvents="none">
        {size && !slow && size.width > 0
          ? renderCanvas({ ...size, tint, still: !motion || !active, onSlow: () => setSlow(true) })
          : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ canvas: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 } });
