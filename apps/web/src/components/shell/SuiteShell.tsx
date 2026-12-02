"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import type { SuiteNavItem } from "../../lib/nav";
import { cn } from "../../lib/utils";
import { SuiteNav } from "./SuiteNav";

/**
 * The frame around every signed-in page: the section menu, a single 56px top bar, and the page.
 * From a laptop up the menu is a fixed rail and only the page scrolls. Below that the menu is a
 * drawer, so the page gets the full width of a tablet or phone.
 */
export function SuiteShell({
  items,
  business,
  account,
  navFooter,
  children,
}: {
  items: SuiteNavItem[];
  /** Which business you are acting for (left of the top bar). */
  business: ReactNode;
  /** Who you are, theme and sign out (right of the top bar). */
  account: ReactNode;
  navFooter?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Choosing a section closes the drawer; so does Escape.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="flex min-h-dvh lg:h-dvh lg:overflow-hidden">
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <SuiteNav items={items} open={open} onClose={() => setOpen(false)} footer={navFooter} />
      <div className="flex min-w-0 flex-1 flex-col lg:overflow-y-auto">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card/90 pr-3 pl-2 backdrop-blur-md sm:gap-3 sm:pr-6 sm:pl-4 lg:h-16 lg:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="suite-nav"
            className="flex size-10 shrink-0 items-center justify-center rounded-lg text-foreground hover:bg-muted lg:hidden"
          >
            <Menu size={20} aria-hidden />
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-3">{business}</div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">{account}</div>
        </header>
        <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
