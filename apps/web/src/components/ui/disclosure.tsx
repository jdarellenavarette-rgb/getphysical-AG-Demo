import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import { buttonClasses } from "./button";

/**
 * An "Edit" control that opens a form in place. A native disclosure, so it works without script,
 * is reachable by keyboard and announces whether it is open.
 */
export function Disclosure({
  label,
  ariaLabel,
  children,
  className,
}: {
  label: string;
  /** Says what is being edited when the visible label alone ("Edit") would not. */
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <details className={cn("group w-full", className)}>
      <summary
        aria-label={ariaLabel}
        className={cn(
          buttonClasses("ghost", "sm"),
          "w-fit cursor-pointer list-none [&::-webkit-details-marker]:hidden",
        )}
      >
        <span className="group-open:hidden">{label}</span>
        <span className="hidden group-open:inline">Close</span>
      </summary>
      <div className="mt-3 rounded-lg border border-border bg-muted/40 p-3 text-left">{children}</div>
    </details>
  );
}
