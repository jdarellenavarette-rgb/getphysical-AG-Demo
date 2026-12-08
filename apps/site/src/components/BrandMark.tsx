import { cn } from "@/lib/utils";

/**
 * GetPhysical lockup (emblem + wordmark). The artwork is a single-colour mark, so it is painted as
 * a mask in the current text colour and follows light and dark surfaces without a second file.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="GetPhysical"
      className={cn("block h-[24px] w-[153px] bg-current", className)}
      style={{
        mask: "url(/brand/getphysical-lockup.png) left center / contain no-repeat",
        WebkitMask: "url(/brand/getphysical-lockup.png) left center / contain no-repeat",
      }}
    />
  );
}
