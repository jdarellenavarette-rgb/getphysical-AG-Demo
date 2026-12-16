"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Tilts its content towards the pointer, like a card held in the hand. Only for devices with a
 * mouse or trackpad; the styles ignore it when reduced motion is requested.
 */
export function Tilt({
  children,
  className,
  max = 10,
}: {
  children: React.ReactNode;
  className?: string;
  max?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const element = ref.current;
    if (!element || event.pointerType !== "mouse") return;
    const box = element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    element.style.setProperty("--tilt-x", `${(-y * max).toFixed(2)}deg`);
    element.style.setProperty("--tilt-y", `${(x * max).toFixed(2)}deg`);
  };
  const onPointerLeave = () => {
    ref.current?.style.setProperty("--tilt-x", "0deg");
    ref.current?.style.setProperty("--tilt-y", "0deg");
  };

  return (
    <div ref={ref} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} className={cn("tilt", className)}>
      <div className="tilt-inner">{children}</div>
    </div>
  );
}
