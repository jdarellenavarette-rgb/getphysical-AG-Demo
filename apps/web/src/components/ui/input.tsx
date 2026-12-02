import type { ComponentProps, LabelHTMLAttributes, SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";

/**
 * One field size for the whole suite: 36px tall with 14px text for a mouse, and 44px with 16px
 * text under a finger (16px is also what stops iOS zooming the page when a field is tapped).
 */
const field =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 hover:border-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-danger pointer-coarse:h-11 pointer-coarse:text-base";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(field, className)} {...props} />;
}

/** A multi-line field with the same edge, padding and text size as `Input`. */
export const textareaClasses = cn(field, "h-auto min-h-24 py-2 leading-normal pointer-coarse:h-auto");

/** The native menu, so it works with every keyboard and screen reader, with the suite's own arrow. */
export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative grid min-w-0">
      <select className={cn(field, "appearance-none truncate pr-9", className)} {...props} />
      <ChevronDown
        size={16}
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
      />
    </span>
  );
}

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("grid content-start gap-1.5 text-[0.8125rem] font-medium text-foreground", className)}
      {...props}
    />
  );
}

/** Inline field error. It takes no room until there is something to say, so forms keep an even rhythm. */
export function FieldError({ id, children }: { id?: string; children?: string }) {
  return (
    <span id={id} className="text-[0.8125rem] font-normal text-danger empty:hidden">
      {children}
    </span>
  );
}
