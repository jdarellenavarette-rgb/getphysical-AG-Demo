import Image from "next/image";
import { cn } from "@/lib/utils";

/* Pictures used on the home page: the emblem, and real screens from the app and the Business Suite. */

/** The GetPhysical emblem filled with the brand gradient, as on the back of the business card. */
export function Emblem({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("block aspect-[512/283] bg-brand", className)}
      style={{
        mask: "url(/brand/getphysical-emblem.png) center / contain no-repeat",
        WebkitMask: "url(/brand/getphysical-emblem.png) center / contain no-repeat",
      }}
    />
  );
}

const WALLET_PHONE = { width: 820, height: 1664 } as const;

/** The Wallet tab on a phone: the owner's own mockup (public/app/wallet.png), with a transparent background. */
export function WalletPhone({ className }: { className?: string }) {
  return (
    <Image
      src="/app/wallet.png"
      alt="The Wallet tab in the app: a GetPhysical VIP card above a list of recent check-ins and memberships."
      width={WALLET_PHONE.width}
      height={WALLET_PHONE.height}
      sizes="320px"
      className={cn("h-auto w-[18.75rem] drop-shadow-[0_30px_40px_rgb(0_0_0/0.6)]", className)}
    />
  );
}

/** Real screens from the GetPhysical app (public/app). Each is 780 by 1688 pixels. */
export const APP_SCREENS = {
  venuesMap: {
    src: "/app/venues-map.webp",
    alt: "The Venues tab: a map of nearby gyms and courts with day pass prices.",
  },
  venuePlans: {
    src: "/app/venue-plans.webp",
    alt: "A gym's page: how busy it is, its amenities and the plans it sells.",
  },
  courtBooking: { src: "/app/court-booking.webp", alt: "A court club's page: a grid of open and booked court times." },
  trackRun: { src: "/app/track-run.webp", alt: "The Track tab: a run timer with distance, pace, calories and a map." },
  trackLift: {
    src: "/app/track-lift.webp",
    alt: "The Track tab: personal bests, a quick workout and training programs.",
  },
  messages: { src: "/app/messages.webp", alt: "Messages from a gym, a coach and a run club." },
} as const;

/** A screenshot of the app in a plain phone frame. */
export function AppScreen({
  screen,
  className,
  sizes = "280px",
  priority = false,
}: {
  screen: keyof typeof APP_SCREENS;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const { src, alt } = APP_SCREENS[screen];
  return (
    <div
      className={cn(
        "w-[15.625rem] shrink-0 overflow-hidden rounded-[2.25rem] bg-[#1d1f25] p-1.5 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/15",
        className,
      )}
    >
      <Image
        src={src}
        alt={alt}
        width={780}
        height={1688}
        sizes={sizes}
        priority={priority}
        className="h-auto w-full rounded-[1.9rem]"
      />
    </div>
  );
}

/** Real screens from the Business Suite (public/app), captured from a demo venue. */
export const SUITE_SCREENS = {
  overview: {
    src: "/app/suite-overview.webp",
    width: 1245,
    height: 980,
    alt: "GymDash overview: active members, check-ins and earnings for the week, a needs-attention list, member growth and the latest check-ins at the door.",
  },
  schedule: {
    src: "/app/suite-schedule.webp",
    width: 1250,
    height: 870,
    alt: "Clubdash schedule: a day of court bookings across four courts, with a form to book a court.",
  },
  inbox: {
    src: "/app/suite-inbox.webp",
    width: 1218,
    height: 660,
    alt: "The inbox: conversations with members, each marked active or lapsed, and a button to send a broadcast.",
  },
} as const;

/** A Business Suite screenshot in a plain browser frame. */
export function SuiteScreen({
  screen,
  className,
  sizes = "(min-width: 1024px) 900px, 100vw",
  priority = false,
}: {
  screen: keyof typeof SUITE_SCREENS;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const { src, alt, width, height } = SUITE_SCREENS[screen];
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl bg-[#1d1f25] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/10",
        className,
      )}
    >
      <div aria-hidden className="flex h-9 items-center gap-1.5 px-4">
        <span className="size-2.5 rounded-full bg-white/20" />
        <span className="size-2.5 rounded-full bg-white/20" />
        <span className="size-2.5 rounded-full bg-white/20" />
        <span className="mx-auto truncate rounded-full bg-white/8 px-4 py-1 text-[0.6875rem] text-muted-foreground">
          business.getphysical.fitness
        </span>
      </div>
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        priority={priority}
        className="block h-auto w-full"
      />
    </div>
  );
}
