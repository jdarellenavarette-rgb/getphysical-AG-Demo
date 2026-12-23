import React from "react";
import { WithSkiaWeb } from "@shopify/react-native-skia/lib/module/web";
import { LiquidMetalFrame, type LiquidMetalProps } from "./LiquidMetalFrame";

/** Skia's engine for the browser, served beside the app (copied there by the web build). */
const opts = { locateFile: (file: string) => `/${file}` };

/**
 * Liquid metal behind its children, in the browser. Skia's engine (a few MB) loads only when a
 * Prism screen first needs it; until then the still prism metal shows.
 */
export function LiquidMetal(props: LiquidMetalProps) {
  return (
    <LiquidMetalFrame
      {...props}
      renderCanvas={(canvas) => (
        <WithSkiaWeb opts={opts} getComponent={() => import("./LiquidMetalCanvas")} componentProps={canvas} />
      )}
    />
  );
}
