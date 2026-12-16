"use client";

import { useEffect } from "react";

/**
 * Eased wheel scrolling (Lenis). Touch scrolling stays native. Skipped for visitors who ask for
 * reduced motion. In-page links (#members and so on) scroll with the same easing and stop below
 * the fixed header.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let destroy: (() => void) | undefined;
    let cancelled = false;
    void import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;
      const lenis = new Lenis({ autoRaf: true, anchors: { offset: -72 }, lerp: 0.11 });
      destroy = () => lenis.destroy();
    });
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, []);
  return null;
}
