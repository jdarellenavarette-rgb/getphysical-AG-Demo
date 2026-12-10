import {
  Activity,
  ArrowRight,
  Check,
  Clock,
  Compass,
  Megaphone,
  MessagesSquare,
  Newspaper,
  ReceiptText,
  UsersRound,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { ButtonLink } from "@/components/Button";
import { WebGLLayer } from "@/components/WebGLLayer";
import { AppScreen, Emblem, SuiteScreen, WalletPhone } from "@/components/scenes";
import { LINKS } from "@/lib/site";
import { cn } from "@/lib/utils";

const HEADLINE = "font-display text-balance text-4xl leading-[1.05] sm:text-5xl";
const EYEBROW = "text-xs font-semibold tracking-[0.2em] text-accent uppercase";
/** One screen tall, less the header. */
const PANEL = "relative flex min-h-[calc(100svh-4rem)] flex-col items-center overflow-hidden px-5 text-center sm:px-8";

/**
 * What each workspace does. Every line is something the Business Suite does today; things that are
 * still being built are listed separately under COMING, not here.
 */
const WORKSPACES: { name: string; audience: string; points: string[] }[] = [
  {
    name: "GymDash",
    audience: "Gyms and studios",
    points: [
      "Scan a member's pass at the door and see who is inside",
      "See whose pass is active, ending this week or lapsed",
      "Run weekly classes with places and a waitlist",
    ],
  },
  {
    name: "Clubdash",
    audience: "Sports clubs and courts",
    points: [
      "Book courts on a day calendar, by the hour",
      "Split one hall into two courts; booking either holds the other",
      "Set hourly and peak rates, and the price is worked out for you",
    ],
  },
  {
    name: "CoachDash",
    audience: "Coaches and trainers",
    points: [
      "Keep your client list and accept new client requests",
      "Sell session packs that count down as you log each session",
      "See which clients have gone quiet",
    ],
  },
  {
    name: "Organizer Pro",
    audience: "Event organizers",
    points: [
      "Publish an event with an entry fee and categories",
      "Take sign-ups with an event code and mark arrivals on the day",
      "Run tournament brackets",
    ],
  },
];

const SHARED: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: MessagesSquare,
    title: "Inbox and broadcasts",
    body: "Reply to one member, or message a whole group such as everyone whose pass has lapsed.",
  },
  {
    icon: Megaphone,
    title: "Posts",
    body: "Write as the business, point a post at a plan or an event, and publish now or later.",
  },
  {
    icon: ReceiptText,
    title: "Plans and sales",
    body: "Set what you sell and what it costs. Every sale is recorded and exports to a spreadsheet.",
  },
  {
    icon: UsersRound,
    title: "Your team",
    body: "Give staff their own sign-in with the right access, and hand over when roles change.",
  },
];

const MEMBER_FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: WalletCards, title: "Wallet", body: "Your pass on your phone. Show the code and you are in." },
  { icon: Activity, title: "Track", body: "Lifts, runs, rides and food in one log, even offline." },
  { icon: Compass, title: "Venues", body: "Gyms, studios and courts around you, on a map." },
  { icon: Newspaper, title: "Feed", body: "Friends and the places you train, in one feed." },
];

/** An honest account of where the product is. Keep in step with docs/PRODUCTION_ROADMAP.md. */
const WORKING = [
  "Check-in at the door with a pass on the member's phone",
  "Members, passes, classes and waitlists",
  "Court calendar with split courts and hourly rates",
  "Client lists and session packs for coaches",
  "Events with sign-ups, arrivals and brackets",
  "Inbox, broadcasts and automated messages",
  "Sales records and desk takings, with spreadsheet export",
  "Team sign-ins and roles",
];
const COMING = [
  "Paying online in the app. Today it runs in test mode, and sales are taken at the desk.",
  "Booking courts and classes from the app. Today bookings are made at the desk.",
  "Business profiles and posts in members' feeds.",
  "The GetPhysical app in the App Store and Google Play. Today it is with a small test group.",
];

const STEPS = [
  {
    title: "The venue sets up",
    body: "Sign in to the Business Suite, pick the workspace that fits, and add your plans, people and schedule.",
  },
  {
    title: "Members join with a code",
    body: "Each business has its own code. Members enter it in the GetPhysical app and are matched to their record.",
  },
  {
    title: "Everyone scans in",
    body: "The member shows a pass, the desk scans it, and the visit lands where both sides can see it.",
  },
] as const;

/** Soft rings behind a panel's picture. */
function Rings({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute left-1/2 -translate-x-1/2", className)}>
      {[36, 56, 78, 104].map((size) => (
        <span
          key={size}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-current opacity-15"
          style={{ width: `${size}rem`, height: `${size}rem` }}
        />
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      {/* Panel 1: the emblem, then the promise. With WebGL the emblem assembles from points and reacts to the pointer. */}
      <section className={cn(PANEL, "justify-center py-12")}>
        <WebGLLayer scene="emblem" placeholder="hero-emblem" />
        <div
          id="hero-emblem"
          className="hero-emblem relative w-56 min-[380px]:w-64 sm:w-[26rem] [@media(max-height:520px)]:w-48"
        >
          <Emblem className="w-full" />
        </div>
        <p
          className="fade-in relative mt-8 text-xs font-semibold tracking-[0.24em] text-muted-foreground uppercase sm:mt-10"
          style={{ "--i": 0 } as React.CSSProperties}
        >
          Now in early access
        </p>
        <h1 className="relative mx-auto mt-5 max-w-4xl text-[2.5rem] leading-[1.02] min-[380px]:text-5xl sm:text-7xl [@media(max-height:520px)]:text-5xl">
          <span className="rise-line" style={{ "--i": 1 } as React.CSSProperties}>
            <span>Run your venue.</span>
          </span>{" "}
          <span className="rise-line" style={{ "--i": 2 } as React.CSSProperties}>
            <span className="text-brand">Find your people.</span>
          </span>
        </h1>
        <p
          className="fade-in relative mx-auto mt-6 max-w-xl text-lg leading-8 text-muted-foreground"
          style={{ "--i": 3 } as React.CSSProperties}
        >
          The front desk, the courts, your clients and your events in one Business Suite, and an app that gets members
          through the door. Built for fitness businesses in the Philippines.
        </p>
        <div
          className="fade-in relative mt-9 flex flex-wrap items-center justify-center gap-3"
          style={{ "--i": 4 } as React.CSSProperties}
        >
          <ButtonLink href={LINKS.signIn}>
            Open your business <ArrowRight className="size-4" />
          </ButtonLink>
          <ButtonLink href="#how-it-works" variant="outline">
            See how it works
          </ButtonLink>
        </div>
      </section>

      {/* Business Suite */}
      <section id="businesses" className="bg-card">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="max-w-3xl">
            <p className={EYEBROW}>For businesses</p>
            <h2 className={cn(HEADLINE, "mt-4")}>One Business Suite, with a workspace for each kind of business.</h2>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              A gym, a court, a coach and a tournament do not run the same way, so each gets its own home screen and
              tools. It is free to start, and you can explore a demo venue before adding your own.
            </p>
          </div>
          <SuiteScreen screen="overview" priority className="reveal mt-12" />
          <p className="mt-4 text-sm text-muted-foreground">
            The GymDash overview, shown with a demo venue&apos;s sample data.
          </p>

          <div className="mt-16 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {WORKSPACES.map((workspace) => (
              <article key={workspace.name} className="reveal border-t-2 border-accent pt-5">
                <h3 className="font-display text-xl">{workspace.name}</h3>
                <p className="mt-1 text-xs font-semibold tracking-[0.14em] text-accent uppercase">
                  {workspace.audience}
                </p>
                <ul className="mt-4 space-y-3">
                  {workspace.points.map((point) => (
                    <li key={point} className="flex gap-2.5 text-sm leading-6 text-muted-foreground">
                      <Check aria-hidden className="mt-1 size-4 shrink-0 text-accent" />
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="mt-20 grid items-center gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
            <SuiteScreen screen="schedule" sizes="(min-width: 1024px) 640px, 92vw" className="reveal" />
            <div>
              <h3 className={cn(HEADLINE, "text-3xl sm:text-4xl")}>A court calendar that knows your hall.</h3>
              <p className="mt-5 text-lg leading-8 text-muted-foreground">
                When a basketball court doubles as two pickleball courts, booking one layout holds the other, with time
                to change over. Nobody has to remember.
              </p>
            </div>
          </div>

          <div className="mt-20 grid items-center gap-10 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
            <div>
              <h3 className={cn(HEADLINE, "text-3xl sm:text-4xl")}>The same tools in every workspace.</h3>
              <p className="mt-5 text-lg leading-8 text-muted-foreground">
                Whatever kind of business you run, you talk to your people, sell and work as a team the same way.
              </p>
            </div>
            <SuiteScreen screen="inbox" sizes="(min-width: 1024px) 640px, 92vw" className="reveal lg:order-none" />
          </div>
          <ul className="mt-12 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {SHARED.map((item) => (
              <li key={item.title} className="reveal">
                <item.icon aria-hidden className="size-6 text-accent" />
                <h4 className="mt-3 font-semibold">{item.title}</h4>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{item.body}</p>
              </li>
            ))}
          </ul>

          <div className="mt-14 flex flex-wrap gap-3">
            <ButtonLink href={LINKS.signIn}>
              Open your business <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/contact?from=founding" variant="outline">
              Talk to us first
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* The GetPhysical app: the one full-colour moment on the page. */}
      <section
        id="members"
        className={cn(
          PANEL,
          "min-h-[min(calc(100svh-4rem),58rem)] bg-linear-to-b from-brand-magenta via-brand-pink to-brand-coral pt-20 text-white sm:pt-24",
        )}
      >
        <WebGLLayer scene="gradient" />
        <Rings className="bottom-0 text-white" />
        <p className="relative text-xs font-semibold tracking-[0.2em] uppercase">For members</p>
        <h2 className={cn(HEADLINE, "relative mt-4 max-w-3xl sm:text-6xl")}>The GetPhysical app is how you walk in.</h2>
        <p className="relative mt-5 max-w-xl text-lg leading-8">
          Your pass, your training log and the places you go. It is with a small test group now; leave your email and we
          will tell you when it opens.
        </p>
        <ButtonLink href="/contact?role=member" className="relative mt-8 bg-white text-[#0c0c0f] hover:bg-white/90">
          Join the waitlist
        </ButtonLink>
        <div className="drift relative mt-14 flex flex-1 items-start justify-center">
          <AppScreen screen="venuesMap" className="mt-16 hidden -rotate-6 lg:block" />
          <AppScreen screen="trackRun" sizes="320px" className="relative z-10 w-[17.5rem] sm:w-[20rem] lg:-mx-6" />
          <AppScreen screen="courtBooking" className="mt-16 hidden rotate-6 lg:block" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="relative overflow-hidden rounded-[2rem] bg-card px-6 pt-12 sm:px-12 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12 lg:pt-0">
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-2.5 bg-linear-to-b from-brand-coral via-brand-pink to-brand-magenta"
          />
          <div className="relative grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:py-14">
            {MEMBER_FEATURES.map((feature) => (
              <div key={feature.title}>
                <feature.icon aria-hidden className="size-7 text-accent" />
                <h3 className="font-display mt-4 text-xl">{feature.title}</h3>
                <p className="mt-2 leading-7 text-muted-foreground">{feature.body}</p>
              </div>
            ))}
          </div>
          <WalletPhone className="relative mx-auto my-12 lg:mr-6" />
        </div>
      </section>

      {/* Where it stands: what works now, and what is still being built. */}
      <section id="status" className="mx-auto max-w-6xl px-5 pb-20 sm:px-8 lg:pb-28">
        <div className="max-w-3xl">
          <p className={EYEBROW}>Where it stands</p>
          <h2 className={cn(HEADLINE, "mt-4")}>GetPhysical is new. Here is exactly what works today.</h2>
          <p className="mt-5 text-lg leading-8 text-muted-foreground">
            We would rather show you the real state of things than promise everything at once.
          </p>
        </div>
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <div className="reveal rounded-3xl bg-card p-7 sm:p-9">
            <h3 className="flex items-center gap-3 text-lg font-semibold">
              <Check aria-hidden className="size-5 text-success" /> Working now
            </h3>
            <ul className="mt-6 space-y-3.5">
              {WORKING.map((item) => (
                <li key={item} className="flex gap-3 leading-7 text-muted-foreground">
                  <Check aria-hidden className="mt-1.5 size-4 shrink-0 text-success" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="reveal rounded-3xl border border-border p-7 sm:p-9">
            <h3 className="flex items-center gap-3 text-lg font-semibold">
              <Clock aria-hidden className="size-5 text-warning" /> Being built
            </h3>
            <ul className="mt-6 space-y-3.5">
              {COMING.map((item) => (
                <li key={item} className="flex gap-3 leading-7 text-muted-foreground">
                  <Clock aria-hidden className="mt-1.5 size-4 shrink-0 text-warning" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-5 pb-20 sm:px-8 lg:pb-28">
        <div className="max-w-3xl">
          <p className={EYEBROW}>How it works</p>
          <h2 className={cn(HEADLINE, "mt-4")}>The venue and the member see the same visit.</h2>
        </div>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="reveal flex gap-5">
              <span className="font-display flex size-11 shrink-0 items-center justify-center rounded-full bg-accent/12 text-lg text-accent">
                {index + 1}
              </span>
              <div>
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 leading-7 text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Founding venues */}
      <section className="px-5 pb-20 sm:px-8 lg:pb-28">
        <div className="bg-brand mx-auto max-w-6xl rounded-[2rem] p-px">
          <div className="rounded-[calc(2rem-1px)] bg-card px-7 py-14 sm:px-14">
            <p className={EYEBROW}>Founding venues</p>
            <h2 className={cn(HEADLINE, "mt-4 max-w-3xl")}>We are opening with a small group of venues.</h2>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
              If you run a gym, a club, a coaching business or events, tell us about it. You will talk directly to the
              people building GetPhysical, not to a sales team.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/contact?from=founding">
                Tell us about your venue <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="/contact?role=member" variant="outline">
                Join the app waitlist
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
