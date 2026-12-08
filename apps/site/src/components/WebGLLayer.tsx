"use client";

import { useEffect, useRef } from "react";

const SCENES = {
  emblem: () => import("@/webgl/emblem-particles"),
  gradient: () => import("@/webgl/gradient-flow"),
} as const;

/**
 * A WebGL canvas that fills its parent section, behind the content.
 *
 * It is an enhancement: the section already looks right without it. The 3D code is fetched only
 * when the section is near the screen and the browser is idle, and not at all for visitors who ask for reduced motion or whose
 * browser has no WebGL. If the first frames come out too slow, it switches itself off again. Once the first frame is ready the section gets `data-webgl="on"`, which
 * the styles use to fade the canvas in (and, for the emblem, the static artwork out).
 *
 * @param placeholder id of the element the scene should sit over, when it needs one
 */
export function WebGLLayer({ scene, placeholder }: { scene: keyof typeof SCENES; placeholder?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const section = canvas?.parentElement;
    if (!canvas || !section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const target = placeholder ? document.getElementById(placeholder) : null;
    if (placeholder && !target) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;
    let idle = 0;

    const stop = () => {
      dispose?.();
      dispose = undefined;
      delete section.dataset.webgl;
    };

    const start = async () => {
      try {
        const { mount } = await SCENES[scene]();
        if (cancelled) return;
        // Too slow on this device: switch off and leave the static version.
        const end = await mount(canvas, target as HTMLElement, section, stop);
        if (cancelled) return end();
        dispose = end;
        section.dataset.webgl = "on";
      } catch {
        // No WebGL, or the context was refused: the static version stays.
      }
    };

    // Wait until the section is near the screen, then until the browser is idle.
    const nearby = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        nearby.disconnect();
        idle = window.requestIdleCallback
          ? window.requestIdleCallback(() => void start(), { timeout: 2000 })
          : window.setTimeout(() => void start(), 400);
      },
      { rootMargin: "300px" },
    );
    nearby.observe(section);

    return () => {
      cancelled = true;
      nearby.disconnect();
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      stop();
    };
  }, [scene, placeholder]);

  return <canvas ref={ref} aria-hidden className="webgl-layer pointer-events-none absolute inset-0 size-full" />;
}
