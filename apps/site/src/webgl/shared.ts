/** Brand gradient stops, as linear-light RGB triples for shaders. */
export const BRAND = {
  coral: [0xfc / 255, 0x83 / 255, 0x64 / 255],
  pink: [0xfb / 255, 0x43 / 255, 0x7f / 255],
  magenta: [0xfc / 255, 0x01 / 255, 0xcd / 255],
} as const;

export type Dispose = () => void;

/**
 * Runs `frame` on every animation frame, but only while `element` is on screen and the tab is
 * visible, so an off-screen canvas costs nothing. Returns a function that stops it for good.
 *
 * It also watches its own speed. If the first second or so of frames come out slower than about
 * 22 a second (a phone without a capable graphics chip, or a browser drawing in software), it calls
 * `onSlow` once so the caller can switch the effect off and leave the static version in place.
 */
export function runWhileVisible(element: Element, frame: (seconds: number) => void, onSlow?: () => void): Dispose {
  let raf = 0;
  let onScreen = false;
  let elapsed = 0;
  let last = 0;
  const samples: number[] = [];
  let judged = false;

  const tick = (now: number) => {
    const delta = last ? Math.min(now - last, 250) : 0;
    last = now;
    elapsed += delta;
    if (!judged && delta > 0) {
      samples.push(delta);
      if (samples.length >= 24) {
        judged = true;
        // Ignore the first frames, which include shader compilation.
        const settled = samples.slice(6).sort((a, b) => a - b);
        const median = settled[Math.floor(settled.length / 2)] ?? 0;
        if (median > 45 && onSlow) {
          raf = 0;
          onSlow();
          return;
        }
      }
    }
    frame(elapsed / 1000);
    raf = requestAnimationFrame(tick);
  };
  const update = () => {
    const shouldRun = onScreen && document.visibilityState === "visible";
    if (shouldRun && !raf) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
    if (!shouldRun && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const observer = new IntersectionObserver((entries) => {
    onScreen = entries.some((entry) => entry.isIntersecting);
    update();
  });
  observer.observe(element);
  document.addEventListener("visibilitychange", update);

  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", update);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };
}
