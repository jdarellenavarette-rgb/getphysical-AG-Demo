import { cn } from "../../lib/utils";

/**
 * GetPhysical lockup (emblem + wordmark) used in the navigation and on signed-out pages.
 * The artwork is a single-colour mark, so it is painted as a mask in the current text colour and
 * follows the light and dark themes without a second file.
 *
 * The lockup is a long, low strip (about 6.4 to 1) and the letters fill only two fifths of its
 * height, so it has to be set taller than it looks like it should: at 28px the wordmark is the
 * size of 14px text. Only the height is given here; the width follows from the artwork's own
 * proportions, and both are in rem so the mark grows with the rest of the page.
 */
const SIZES = {
  /** Side menu. */
  md: { mark: "h-7", tagline: "text-[0.625rem]", gap: "gap-1.5" },
  /** Top of a signed-out page on a phone or tablet. */
  lg: { mark: "h-9 sm:h-10", tagline: "text-[0.6875rem] sm:text-xs", gap: "gap-2" },
  /** The brand panel beside the sign-in form. */
  xl: { mark: "h-11 xl:h-[3.25rem]", tagline: "text-xs xl:text-[0.8125rem]", gap: "gap-2.5" },
} as const;

const LOCKUP = "url(/brand/getphysical-lockup.png) left center / contain no-repeat";
const EMBLEM = "url(/brand/getphysical-emblem.png) left center / contain no-repeat";

export function BrandMark({
  className,
  tagline = false,
  size = "md",
}: {
  className?: string;
  tagline?: boolean;
  size?: keyof typeof SIZES;
}) {
  return (
    <span className={cn("inline-flex flex-col", SIZES[size].gap, className)}>
      <span
        role="img"
        aria-label="GetPhysical"
        className={cn("block aspect-[1200/188] bg-current", SIZES[size].mark)}
        style={{ mask: LOCKUP, WebkitMask: LOCKUP }}
      />
      {tagline && (
        <span className={cn("font-semibold tracking-[0.2em] text-muted-foreground uppercase", SIZES[size].tagline)}>
          Business Suite
        </span>
      )}
    </span>
  );
}

/** The emblem alone, for places too narrow for the wordmark. */
export function BrandEmblem({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="GetPhysical"
      className={cn("block aspect-[512/283] h-6 bg-current", className)}
      style={{ mask: EMBLEM, WebkitMask: EMBLEM }}
    />
  );
}
