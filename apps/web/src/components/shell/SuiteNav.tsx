"use client";

import { useEffect } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Home,
  Megaphone,
  MessageSquare,
  ScanLine,
  Settings,
  ShoppingCart,
  Tags,
  Trophy,
  Wallet,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import type { SuiteNavItem } from "../../lib/nav";
import { cn } from "../../lib/utils";
import { BrandMark } from "./BrandMark";

const ICONS: Record<SuiteNavItem["icon"], LucideIcon> = {
  home: Home,
  members: Users,
  checkin: ScanLine,
  inbox: MessageSquare,
  posts: Megaphone,
  plans: Tags,
  payouts: Wallet,
  sales: ShoppingCart,
  settings: Settings,
  clients: ClipboardList,
  events: Trophy,
  schedule: CalendarDays,
  classes: CalendarRange,
  till: Banknote,
};

/** The menu reads as three short lists rather than one long one. Settings sits apart at the end. */
const GROUPS: { label: string | null; sections: SuiteNavItem["icon"][] }[] = [
  { label: null, sections: ["home", "checkin", "schedule", "classes", "events", "clients", "members"] },
  { label: "Reach", sections: ["inbox", "posts"] },
  { label: "Money", sections: ["till", "plans", "sales", "payouts"] },
];

/**
 * Shown on a menu item while its page is being fetched. The suite has no route-level loading
 * placeholder (it made in-place updates hang; see lib/use-server-form), so this is how a slow page
 * change is acknowledged.
 */
function PendingMark() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={cn(
        "ml-auto size-1.5 shrink-0 rounded-full bg-primary transition-opacity",
        pending ? "animate-pulse opacity-100" : "opacity-0",
      )}
    />
  );
}

function NavLink({ item, active, onNavigate }: { item: SuiteNavItem; active: boolean; onNavigate: () => void }) {
  const Icon = ICONS[item.icon];
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "flex h-9 shrink-0 items-center gap-2.5 rounded-lg px-2.5 text-sm whitespace-nowrap transition-colors pointer-coarse:h-11",
        active
          ? "bg-foreground/[0.07] font-semibold text-foreground"
          : "font-medium text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground",
      )}
    >
      <Icon size={18} strokeWidth={active ? 2.25 : 2} aria-hidden className={active ? "text-primary" : undefined} />
      {item.label}
      <PendingMark />
    </Link>
  );
}

/**
 * Section navigation. A fixed side rail from a laptop up; on tablets and phones it is a drawer
 * that slides in over the page, opened from the menu button in the top bar.
 */
export function SuiteNav({
  items,
  open,
  onClose,
  footer,
}: {
  items: SuiteNavItem[];
  open: boolean;
  onClose: () => void;
  footer?: React.ReactNode;
}) {
  // Marks the page as interactive, so browser tests know buttons are wired before they click.
  useEffect(() => {
    document.documentElement.dataset.ready = "1";
  }, []);
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const grouped = GROUPS.map((group) => ({
    label: group.label,
    items: items.filter((item) => group.sections.includes(item.icon)),
  })).filter((group) => group.items.length > 0);
  const known = new Set(GROUPS.flatMap((group) => group.sections));
  const rest = items.filter((item) => !known.has(item.icon));

  return (
    <nav
      id="suite-nav"
      aria-label="Business Suite sections"
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-[min(17.5rem,85vw)] flex-col border-r border-border bg-card transition-[translate,visibility] duration-200 ease-out",
        "lg:static lg:z-auto lg:w-60 lg:shrink-0 lg:translate-x-0 lg:transition-none xl:w-64",
        open ? "visible translate-x-0 shadow-2xl lg:shadow-none" : "invisible -translate-x-full lg:visible",
      )}
    >
      <div className="flex h-14 shrink-0 items-center justify-between px-4 lg:h-16 lg:px-5">
        <Link href="/" onClick={onClose} className="rounded-md">
          <BrandMark />
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
        >
          <X size={20} aria-hidden />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-3 pt-2 pb-4">
        {grouped.map((group) => (
          <div key={group.label ?? "main"} className="grid gap-0.5">
            {group.label && (
              <p className="px-2.5 pb-1 text-[0.6875rem] font-semibold tracking-[0.08em] text-muted-foreground/80 uppercase">
                {group.label}
              </p>
            )}
            {group.items.map((item) => (
              <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={onClose} />
            ))}
          </div>
        ))}
        {rest.length > 0 && (
          <div className="mt-auto grid gap-0.5 border-t border-border pt-3">
            {rest.map((item) => (
              <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={onClose} />
            ))}
          </div>
        )}
      </div>
      {footer && <div className="shrink-0 border-t border-border px-5 py-3">{footer}</div>}
    </nav>
  );
}
