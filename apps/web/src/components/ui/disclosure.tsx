import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";
import { buttonClasses } from "./button";

/**
 * An "Edit" control that opens a form in place. A native disclosure, so it works without script,
 * is reachable by keyboard and announces whether it is open.
 *
 * Closed, it is one small button that sits in a row with its neighbours (Remove, Switch off…).
 * Open, it takes the full row so the form gets the width of the card or cell it is in.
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
    <details className={cn("group min-w-0 open:w-full open:basis-full", className)}>
      <summary
        aria-label={ariaLabel}
        className={cn(
          buttonClasses("ghost", "sm"),
          "w-fit cursor-pointer list-none text-muted-foreground hover:text-foreground group-open:bg-muted group-open:text-foreground [&::-webkit-details-marker]:hidden",
        )}
      >
        <span className="group-open:hidden">{label}</span>
        <span className="hidden group-open:inline">Close</span>
        <ChevronDown size={14} aria-hidden className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-2 min-w-60 rounded-lg border border-border bg-muted/40 p-3 text-left">{children}</div>
    </details>
  );
}
