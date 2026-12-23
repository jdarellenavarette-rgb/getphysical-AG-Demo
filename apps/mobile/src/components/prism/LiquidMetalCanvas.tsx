import React, { useCallback } from "react";
import { Canvas, Fill, Shader, Skia, useClock } from "@shopify/react-native-skia";
import { runOnJS, useDerivedValue, useFrameCallback, useSharedValue } from "react-native-reanimated";
import { LIQUID_METAL_SKSL } from "./liquidShader";

export interface LiquidMetalCanvasProps {
  width: number;
  height: number;
  /** 0 is pure chrome; 1 is fully prism-coloured. */
  tint: number;
  /** Stops the flow (Reduce motion, off-screen, in the background): a still frame is drawn. */
  still: boolean;
  /** Called once if frames come too slowly, so the caller can switch to a lighter look. */
  onSlow?: () => void;
}

const effect = Skia.RuntimeEffect.Make(LIQUID_METAL_SKSL);
/** Frames slower than this on average (over the first 2 seconds) count as too slow. */
const SLOW_FRAME_MS = 30;

/** The liquid metal surface, drawn on the graphics chip. Its time runs on the UI thread. */
export default function LiquidMetalCanvas({ width, height, tint, still, onSlow }: LiquidMetalCanvasProps) {
  const clock = useClock();
  const uniforms = useDerivedValue(
    () => ({ size: [width, height], time: still ? 7.5 : clock.value / 1000, tint }),
    [width, height, still, tint],
  );
  // Measures how smoothly it draws; a phone that can't keep up gets the still version.
  const frames = useSharedValue(0);
  const total = useSharedValue(0);
  const done = useSharedValue(false);
  const reportSlow = useCallback(() => onSlow?.(), [onSlow]);
  useFrameCallback((frame) => {
    if (done.value || still || frame.timeSincePreviousFrame === null) return;
    frames.value += 1;
    total.value += frame.timeSincePreviousFrame;
    if (frames.value < 120) return;
    done.value = true;
    if (total.value / frames.value > SLOW_FRAME_MS) runOnJS(reportSlow)();
  });
  if (!effect) return null;
  return (
    <Canvas style={{ position: "absolute", left: 0, top: 0, width, height }} pointerEvents="none">
      <Fill>
        <Shader source={effect} uniforms={uniforms} />
      </Fill>
    </Canvas>
  );
}
