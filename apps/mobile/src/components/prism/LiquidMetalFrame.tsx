import React, { useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { PRISM } from "../../theme/brand";
import { useMotionAllowed } from "./useMotionAllowed";
import { PEARL_ACTIVE } from "../../theme/savedTheme";

export interface LiquidMetalProps {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  /** 0 is pure chrome; 1 is fully prism-coloured. */
  tint?: number;
  /** Set false when the surface is off-screen (another tab), so it stops drawing. */
  active?: boolean;
  /** Only an arc of metal (a progress ring), on a clear background. */
  arc?: { stroke: number; sweep: number };
}

/** The look while Skia's engine loads (the metal itself takes over as soon as it can draw). */
const stillChrome: ViewStyle = {
  backgroundColor: "#2A2840",
  backgroundImage:
    "linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,0.25) 100%), " +
    `linear-gradient(115deg, ${PRISM[0]} 0%, ${PRISM[1]} 30%, #3A3F4C 50%, ${PRISM[3]} 72%, ${PRISM[4]} 100%)`,
};

/** Pearl's still look: white glass with a faint pastel sheen. */
const stillPearl: ViewStyle = {
  backgroundColor: "#ECEBF2",
  backgroundImage:
    "linear-gradient(180deg, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0) 50%, rgba(120,115,140,0.12) 100%), " +
    "linear-gradient(115deg, #E9E3FF 0%, #E3F4F8 30%, #F7F6FA 50%, #F6ECDC 72%, #F7E4EF 100%)",
};
export const stillMetal: ViewStyle = PEARL_ACTIVE ? stillPearl : stillChrome;

/** Resolutions to try, from full down; past the last, the liquid holds still. */
const STEPS = [1, 0.5, 0.35];

export type CanvasRenderer = (props: {
  width: number;
  height: number;
  tint: number;
  still: boolean;
  /** Fraction of full resolution to draw at: 1, then less on a phone that can't keep up. */
  scale: number;
  onSlow: () => void;
  arc?: { stroke: number; sweep: number };
}) => React.ReactNode;

/** A surface of liquid metal behind its children. The canvas is drawn by `renderCanvas` once sized. */
export function LiquidMetalFrame({
  style,
  children,
  tint = 0.85,
  active = true,
  arc,
  renderCanvas,
}: LiquidMetalProps & { renderCanvas: CanvasRenderer }) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  // A slow phone steps down, never back to a flat gradient: half resolution, a third, then a still
  // frame of the same liquid. The surface is smooth, so a lower resolution looks the same.
  const [step, setStep] = useState(0);
  const motion = useMotionAllowed();
  return (
    <View
      style={[style, !arc && stillMetal, { overflow: "hidden" }]}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      <View style={styles.canvas} pointerEvents="none">
        {size && size.width > 0 ? (
          <View key={step} style={styles.canvas}>
            {renderCanvas({
              ...size,
              tint,
              arc,
              scale: STEPS[Math.min(step, STEPS.length - 1)]!,
              still: !motion || !active || step >= STEPS.length,
              onSlow: () => setStep((s) => Math.min(s + 1, STEPS.length)),
            })}
          </View>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ canvas: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 } });
