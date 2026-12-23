import React, { useCallback, useMemo } from "react";
import { Canvas, Group, Path, Rect, Shader, Skia, useClock } from "@shopify/react-native-skia";
import { View } from "react-native";
import { runOnJS, useDerivedValue, useFrameCallback, useSharedValue } from "react-native-reanimated";
import { LIQUID_METAL_SKSL } from "./liquidShader";
import { PEARL_ACTIVE } from "../../theme/savedTheme";

export interface LiquidMetalCanvasProps {
  width: number;
  height: number;
  /** 0 is pure chrome; 1 is fully prism-coloured. */
  tint: number;
  /** Stops the flow (Reduce motion, off-screen, in the background): a still frame is drawn. */
  still: boolean;
  /** Fraction of full resolution to draw at; the picture is stretched back to full size. */
  scale?: number;
  /** Called once if frames come too slowly, so the caller can draw at a lower resolution. */
  onSlow?: () => void;
  /** Draw only an arc of this thickness, from the top clockwise through `sweep` degrees (a ring). */
  arc?: { stroke: number; sweep: number };
}

const effect = Skia.RuntimeEffect.Make(LIQUID_METAL_SKSL);
/**
 * Frames slower than this on average (over the first second) count as too slow: about 22 a second.
 * Well above 33 ms, so a phone capped at 30 a second (an iPhone in Low Power Mode) keeps it all.
 */
const SLOW_FRAME_MS = 45;

/** The liquid metal surface, drawn on the graphics chip. Its time runs on the UI thread. */
export default function LiquidMetalCanvas({
  width,
  height,
  tint,
  still,
  onSlow,
  arc,
  scale = 1,
}: LiquidMetalCanvasProps) {
  const clock = useClock();
  const uniforms = useDerivedValue(
    () => ({ size: [width, height], time: still ? 7.5 : clock.value / 1000, tint, light: PEARL_ACTIVE ? 1 : 0 }),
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
    if (frames.value < 60) return;
    done.value = true;
    if (total.value / frames.value > SLOW_FRAME_MS) runOnJS(reportSlow)();
  });
  const ring = useMemo(() => {
    if (!arc || arc.sweep <= 0) return null;
    const inset = arc.stroke / 2;
    const oval = Skia.XYWHRect(inset, inset, width - arc.stroke, height - arc.stroke);
    return Skia.PathBuilder.Make().arcToOval(oval, -90, Math.min(arc.sweep, 359.9), true).build();
  }, [arc, width, height]);
  if (!effect) return null;
  // Drawn small and stretched back up: the shader still sees full-size coordinates, so it looks the same.
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: width * scale,
        height: height * scale,
        transformOrigin: "top left",
        transform: [{ scale: 1 / scale }],
      }}
    >
      <Canvas style={{ width: width * scale, height: height * scale }} pointerEvents="none">
        <Group transform={[{ scale }]}>
          {arc ? (
            ring && (
              <Path path={ring} style="stroke" strokeWidth={arc.stroke} strokeCap="round">
                <Shader source={effect} uniforms={uniforms} />
              </Path>
            )
          ) : (
            <Rect x={0} y={0} width={width} height={height}>
              <Shader source={effect} uniforms={uniforms} />
            </Rect>
          )}
        </Group>
      </Canvas>
    </View>
  );
}
