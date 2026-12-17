import Image from "next/image";
import { CheckCircle2, ScanLine } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Drawn product scenes. They illustrate what each part of GetPhysical does; they are not screenshots,
 * and every one is hidden from screen readers because the text beside it says the same thing.
 */

const SURFACE =
  "rounded-3xl bg-[#1d1f25] text-card-foreground shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/10";

function Caption({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">{children}</p>;
}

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

/** The venue's check-in screen. */
export function DeskScene({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn(SURFACE, "w-[18.75rem] p-5 select-none", className)}>
      <div className="flex items-center justify-between">
        <Caption>Check-in</Caption>
        <ScanLine className="size-4 text-muted-foreground" />
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-success-muted p-3.5">
        <CheckCircle2 className="size-8 shrink-0 text-success" />
        <div>
          <p className="text-sm font-semibold">Welcome in</p>
          <p className="text-xs text-white/85">Monthly pass · Active</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-muted p-3.5">
          <p className="font-display text-3xl">37</p>
          <p className="text-[11px] text-muted-foreground">Inside now</p>
        </div>
        <div className="rounded-2xl bg-muted p-3.5">
          <p className="font-display text-3xl">128</p>
          <p className="text-[11px] text-muted-foreground">Check-ins today</p>
        </div>
      </div>
      <div className="mt-4 flex h-14 items-end gap-1.5">
        {[30, 55, 80, 45, 25, 35, 60, 95, 70, 40].map((height, index) => (
          <span
            key={index}
            className={cn("flex-1 rounded-sm", index === 7 ? "bg-brand" : "bg-border")}
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </div>
  );
}

/** A court calendar: one hall that can be booked whole or as two courts. */
export function CourtScene({ className }: { className?: string }) {
  const hours = ["4 PM", "5 PM", "6 PM", "7 PM"];
  return (
    <div aria-hidden className={cn(SURFACE, "w-[18.75rem] p-5 select-none", className)}>
      <Caption>Courts · Today</Caption>
      <div className="mt-3 grid grid-cols-[2.5rem_1fr_1fr] gap-x-2 text-[11px]">
        <span />
        <span className="pb-2 font-semibold">Pickleball A</span>
        <span className="pb-2 font-semibold">Pickleball B</span>
        {hours.map((hour, row) => (
          <div key={hour} className="col-span-3 grid h-11 grid-cols-subgrid items-stretch border-t border-border py-1">
            <span className="pt-1 text-muted-foreground">{hour}</span>
            {row === 1 ? (
              <span className="col-span-2 flex items-center rounded-lg bg-brand px-2.5 font-semibold text-[#0c0c0f]">
                Main Court · League night
              </span>
            ) : (
              <>
                <span
                  className={cn(
                    "flex items-center rounded-lg px-2.5",
                    row === 0 ? "bg-muted" : row === 2 ? "bg-accent/15" : "",
                  )}
                >
                  {row === 0 ? "Open play" : row === 2 ? "Booked · 4" : ""}
                </span>
                <span
                  className={cn(
                    "flex items-center rounded-lg px-2.5",
                    row === 3 ? "bg-accent/15" : row === 0 ? "bg-muted" : "",
                  )}
                >
                  {row === 3 ? "Booked · 2" : row === 0 ? "Open play" : ""}
                </span>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A coach's client list with session packs counting down. */
export function ClientsScene({ className }: { className?: string }) {
  const clients = [
    { name: "Client A", initial: "A", note: "Session 7 of 10", used: 70, flag: false },
    { name: "Client B", initial: "B", note: "Quiet for 9 days", used: 30, flag: true },
    { name: "Client C", initial: "C", note: "Session 2 of 5", used: 40, flag: false },
  ];
  return (
    <div aria-hidden className={cn(SURFACE, "w-[18.75rem] p-5 select-none", className)}>
      <Caption>Clients</Caption>
      <ul className="mt-3 space-y-3">
        {clients.map((client) => (
          <li key={client.name} className="flex items-center gap-3 rounded-2xl bg-muted p-3">
            <span className="font-display flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/12 text-sm text-accent">
              {client.initial}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-semibold">{client.name}</p>
                <p className={cn("text-[11px]", client.flag ? "font-semibold text-warning" : "text-muted-foreground")}>
                  {client.note}
                </p>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
                <div className="h-full rounded-full bg-brand" style={{ width: `${client.used}%` }} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** An event filling up, with a small bracket. */
export function EventScene({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn(SURFACE, "w-[18.75rem] p-5 select-none", className)}>
      <Caption>Next event</Caption>
      <p className="font-display mt-2 text-lg leading-tight">Open doubles</p>
      <div className="mt-3 flex items-end justify-between">
        <p className="font-display text-3xl">
          26<span className="text-base text-muted-foreground"> / 32</span>
        </p>
        <p className="text-[11px] text-muted-foreground">places taken</p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-border">
        <div className="h-full w-[81%] rounded-full bg-brand" />
      </div>
      <div className="mt-5 grid grid-cols-[1fr_1fr] items-center gap-4 text-[11px]">
        <div className="space-y-2">
          {["Pair 1", "Pair 2", "Pair 3", "Pair 4"].map((pair, index) => (
            <p
              key={pair}
              className={cn("rounded-lg px-2.5 py-1.5", index % 2 === 0 ? "bg-accent/15 font-semibold" : "bg-muted")}
            >
              {pair}
            </p>
          ))}
        </div>
        <div className="space-y-9">
          <p className="rounded-lg bg-brand px-2.5 py-1.5 font-semibold text-[#0c0c0f]">Pair 1</p>
          <p className="rounded-lg bg-muted px-2.5 py-1.5">Pair 3</p>
        </div>
      </div>
    </div>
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

/** Real screens from the Business Suite (public/app), captured from a sample workspace with placeholder names. */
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
