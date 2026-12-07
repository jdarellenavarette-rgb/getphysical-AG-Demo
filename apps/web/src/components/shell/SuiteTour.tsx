"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { TOUR_SEEN_COOKIE, TOUR_START_EVENT, type TourStep } from "../../lib/tour";
import { Button } from "../ui/button";

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const GAP = 14;
const CARD_WIDTH = 340;
/** Room kept for the card when it sits beside a menu item near the bottom of the screen. */
const CARD_ROOM = 250;

function measure(target: string | null): Box | null {
  if (!target) return null;
  const element = document.querySelector<HTMLElement>(`[data-tour="${target}"]`);
  if (!element) return null;
  const { top, left, width, height } = element.getBoundingClientRect();
  return width > 0 && height > 0 ? { top, left, width, height } : null;
}

/** Where the card goes: beside the menu item on a wide screen, under it when the menu is a strip. */
function cardPosition(box: Box): CSSProperties {
  const besideLeft = box.left + box.width + GAP;
  if (besideLeft + CARD_WIDTH <= window.innerWidth - GAP) {
    return {
      left: besideLeft,
      top: Math.max(GAP, Math.min(box.top, window.innerHeight - CARD_ROOM)),
      width: CARD_WIDTH,
    };
  }
  return { left: GAP, right: GAP, top: box.top + box.height + GAP };
}

/**
 * A short walk through the menu, one item at a time. It opens by itself the first time someone
 * uses the suite and again whenever they ask for it; it reads and changes nothing in the business.
 */
export function SuiteTour({ steps, autoStart }: { steps: TourStep[]; autoStart: boolean }) {
  const [index, setIndex] = useState<number | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const step = index === null ? null : (steps[index] ?? null);
  const target = step?.target ?? null;

  useEffect(() => {
    if (autoStart) setIndex(0);
    const start = () => setIndex(0);
    window.addEventListener(TOUR_START_EVENT, start);
    return () => window.removeEventListener(TOUR_START_EVENT, start);
  }, [autoStart]);

  const close = useCallback(() => {
    document.cookie = `${TOUR_SEEN_COOKIE}=1; path=/; max-age=31536000; samesite=lax`;
    setIndex(null);
  }, []);
  const go = useCallback(
    (by: number) =>
      setIndex((current) => (current === null ? null : Math.min(steps.length - 1, Math.max(0, current + by)))),
    [steps.length],
  );

  // Bring the menu item into view, then keep the highlight on it while the page moves or resizes.
  useLayoutEffect(() => {
    if (index === null) return;
    if (target) {
      document.querySelector(`[data-tour="${target}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
    }
    const update = () => setBox(measure(target));
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [index, target]);

  useEffect(() => {
    if (index === null) return;
    cardRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, close, go]);

  if (index === null || !step) return null;
  const last = index === steps.length - 1;

  return (
    <div className="fixed inset-0 z-50">
      {/* Dims the page and keeps clicks off it. Around a menu item, the dimming is that item's own shadow. */}
      <div className={box ? "absolute inset-0" : "absolute inset-0 bg-black/60"} />
      {box && (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-xl ring-2 ring-primary shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] transition-all duration-200"
          style={{ top: box.top - 4, left: box.left - 4, width: box.width + 8, height: box.height + 8 }}
        />
      )}
      <div className={box ? "contents" : "absolute inset-0 flex items-center justify-center p-4"}>
        <div
          ref={cardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-title"
          aria-describedby="tour-body"
          tabIndex={-1}
          className={
            "rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xl outline-none " +
            (box ? "absolute" : "relative w-full max-w-md")
          }
          style={box ? cardPosition(box) : undefined}
        >
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase" aria-live="polite">
            Step {index + 1} of {steps.length}
          </p>
          <h2 id="tour-title" className="mt-1 text-lg font-bold">
            {step.title}
          </h2>
          <p id="tour-body" className="mt-1.5 text-sm text-muted-foreground">
            {step.body}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            {last ? (
              <span />
            ) : (
              <Button variant="ghost" size="sm" onClick={close}>
                Skip tour
              </Button>
            )}
            <div className="flex items-center gap-2">
              {index > 0 && (
                <Button variant="secondary" size="sm" onClick={() => go(-1)}>
                  Back
                </Button>
              )}
              <Button size="sm" onClick={last ? close : () => go(1)}>
                {last ? "Done" : "Next"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
