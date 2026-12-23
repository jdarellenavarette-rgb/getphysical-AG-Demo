import { useEffect, useState } from "react";
import { Image } from "react-native";

/** Instagram's limits for feed media: no taller than 4:5, no wider than 1.91:1. */
export const TALLEST = 4 / 5;
export const WIDEST = 1.91;

const known = new Map<string, number>();
const clamp = (ratio: number) => Math.min(WIDEST, Math.max(TALLEST, ratio));

/**
 * A photo's width ÷ height, kept within Instagram's limits, so the feed shows it at its own shape
 * (only a photo taller than 4:5 or wider than 1.91:1 is trimmed). Square until the photo's size is
 * known; remembered for the session so scrolling back doesn't jump.
 */
export function useMediaRatio(url: string | null | undefined): number {
  const [ratio, setRatio] = useState(() => (url ? (known.get(url) ?? 1) : 1));
  useEffect(() => {
    if (!url) return;
    const cached = known.get(url);
    if (cached) {
      setRatio(cached);
      return;
    }
    let live = true;
    Image.getSize(
      url,
      (width, height) => {
        if (!width || !height) return;
        const next = clamp(width / height);
        known.set(url, next);
        if (live) setRatio(next);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [url]);
  return ratio;
}
