import React from "react";
import LiquidMetalCanvas from "./LiquidMetalCanvas";
import { LiquidMetalFrame, type LiquidMetalProps } from "./LiquidMetalFrame";

/** Liquid metal behind its children (iPhone and Android: Skia is built into the app). */
export function LiquidMetal(props: LiquidMetalProps) {
  return <LiquidMetalFrame {...props} renderCanvas={(canvas) => <LiquidMetalCanvas {...canvas} />} />;
}
