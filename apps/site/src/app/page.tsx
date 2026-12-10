import {
  Activity,
  ArrowRight,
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
import { Tilt } from "@/components/Tilt";
import { WebGLLayer } from "@/components/WebGLLayer";
import { AppScreen, ClientsScene, Emblem, EventScene, SuiteScreen, WalletPhone } from "@/components/scenes";
import { LINKS } from "@/lib/site";
import { cn } from "@/lib/utils";

const HEADLINE = "font-display text-balance text-4xl leading-[1.05] sm:text-5xl";
/** One screen tall, less the header. */
const PANEL = "relative flex min-h-[calc(100svh-4rem)] flex-col items-center overflow-hidden px-5 text-center sm:px-8";
/** For panels that end in a picture: on very tall screens they stop growing, so the gap above the picture stays sensible. */
const PANEL_CAPPED = "min-h-[min(calc(100svh-4rem),58rem)]";

interface Workspace {
  name: string;
  audience: string;
  body: string;
  scene: React.ReactNode;
  /** Backdrop behind the scene. */
  tile: string;
  /** True when the scene is a real screenshot: it fills the tile from the top instead of floating in it. */
  real?: boolean;
}

const WORKSPACES: Workspace[] = [
  {
    name: "GymDash",
    audience: "Gyms and studios",
    body: "Scan members in, see who is inside, and keep passes, classes and waitlists in order.",
    scene: <SuiteScreen screen="overview" sizes="(min-width: 768px) 520px, 92vw" className="w-full" />,
    tile: "bg-brand",
    real: true,
  },
  {
    name: "Clubdash",
    audience: "Sports clubs and courts",
    body: "A court calendar that knows one hall can be two courts, with hourly and peak prices worked out for you.",
    scene: <SuiteScreen screen="schedule" sizes="(min-width: 768px) 520px, 92vw" className="w-full" />,
    tile: "bg-muted",
    real: true,
  },
  {
    name: "CoachDash",
    audience: "Coaches and trainers",
    body: "See who is waiting on you and who went quiet. Session packs count down as you log.",
    scene: <ClientsScene />,
    tile: "bg-muted",
  },
  {
    name: "Organizer Pro",
    audience: "Event organizers",
    body: "Publish events with fees and categories, track sign-ups and arrivals, and run the bracket.",
    scene: <EventScene />,
    tile: "bg-brand",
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

/** Real app screens shown in the "Inside the app" row. */
const APP_TOUR = [
  {
    screen: "venuesMap",
    title: "Find a place to train",
    body: "Gyms, studios and courts near you, with prices on the map.",
  },
  {
    screen: "venuePlans",
    title: "See it before you go",
    body: "How busy it is right now, what it offers and what a pass costs.",
  },
  { screen: "courtBooking", title: "Pick a court and a time", body: "Open and booked hours, court by court." },
  { screen: "trackRun", title: "Track the session", body: "Time, distance and pace for a run, ride, walk or game." },
  { screen: "messages", title: "Hear from your venue", body: "Your gym, your coach and your club, in one inbox." },
] as const;

const MARQUEE = ["Gyms", "Studios", "Sports clubs", "Courts", "Coaches", "Organizers", "Members"] as const;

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

/** Soft rings behind a panel's scene. */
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

      {/* A moving band of who it is for. Decorative: the same words are in the sections below. */}
      <div aria-hidden className="overflow-hidden border-y border-border bg-background py-5">
        <div className="marquee-track font-display text-2xl whitespace-nowrap text-muted-foreground uppercase sm:text-3xl">
          {[0, 1].map((copy) => (
            <span key={copy} className="flex shrink-0 items-center">
              {MARQUEE.map((word) => (
                <span key={word} className="flex items-center">
                  <span className="px-7">{word}</span>
                  <span className="bg-brand size-2.5 rounded-full" />
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* Panel 2: businesses. Like the front of the card: a plain surface with the gradient stripe down the left edge. */}
      <section className={cn(PANEL, PANEL_CAPPED, "bg-card pt-20 sm:pt-24")}>
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-3 bg-linear-to-b from-brand-coral via-brand-pink to-brand-magenta sm:w-8"
        />
        <Rings className="bottom-0 text-foreground" />
        <h2 className={cn(HEADLINE, "relative max-w-3xl sm:text-6xl")}>Software for the places people train</h2>
        <ButtonLink href="#businesses" className="relative mt-8">
          For businesses
        </ButtonLink>
        <div className="relative mt-14 flex w-full max-w-4xl flex-1 flex-col justify-end">
          <SuiteScreen screen="overview" priority className="rounded-b-none" />
        </div>
      </section>

      {/* Panel 3: members, on the full gradient. Magenta sits behind the headline so white text stays readable. */}
      <section
        className={cn(
          PANEL,
          PANEL_CAPPED,
          "bg-linear-to-b from-brand-magenta via-brand-pink to-brand-coral pt-20 text-white sm:pt-24",
        )}
      >
        <WebGLLayer scene="gradient" />
        <Rings className="bottom-0 text-white" />
        <h2 className={cn(HEADLINE, "relative max-w-3xl sm:text-6xl")}>One app for everything you train for</h2>
        <ButtonLink href="#members" className="relative mt-8 bg-white text-[#0c0c0f] hover:bg-white/90">
          For members
        </ButtonLink>
        <div className="drift relative mt-14 flex flex-1 items-start justify-center">
          <AppScreen screen="venuesMap" className="mt-16 hidden -rotate-6 lg:block" />
          <AppScreen
            screen="trackRun"
            priority
            sizes="320px"
            className="relative z-10 w-[17.5rem] sm:w-[20rem] lg:-mx-6"
          />
          <AppScreen screen="courtBooking" className="mt-16 hidden rotate-6 lg:block" />
        </div>
      </section>

      {/* Workspaces */}
      <section id="businesses" className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className={HEADLINE}>One Business Suite. A workspace for each kind of business.</h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
            Free to start. Explore with a demo venue before you add your own.
          </p>
          <ButtonLink href={LINKS.signIn} className="mt-8">
            Open your business
          </ButtonLink>
        </div>
        <div className="mt-16 grid gap-x-8 gap-y-14 md:grid-cols-2">
          {WORKSPACES.map((workspace) => (
            <article key={workspace.name} className="reveal min-w-0 text-center">
              <div
                className={cn(
                  "flex justify-center overflow-hidden rounded-[2rem] text-left",
                  workspace.real
                    ? "items-start px-5 pt-6 sm:px-8 sm:pt-8 md:h-[23.75rem]"
                    : "h-[23.75rem] items-center",
                  workspace.tile,
                )}
              >
                {workspace.real ? workspace.scene : <div className="max-[379px]:scale-[0.86]">{workspace.scene}</div>}
              </div>
              <h3 className="font-display mt-8 text-2xl">{workspace.name}</h3>
              <p className="mt-1 text-sm font-semibold tracking-[0.14em] text-accent uppercase">{workspace.audience}</p>
              <p className="mx-auto mt-3 max-w-sm leading-7 text-muted-foreground">{workspace.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* In every workspace */}
      <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8 lg:pb-32">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
          <div>
            <h2 className={cn(HEADLINE, "text-3xl sm:text-4xl")}>The same tools in every workspace</h2>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              Whatever kind of business you run, you talk to your people, sell and work as a team the same way.
            </p>
            <ButtonLink href="/contact" variant="outline" className="mt-8">
              Talk to us first
            </ButtonLink>
          </div>
          <SuiteScreen screen="inbox" sizes="(min-width: 1024px) 640px, 92vw" className="reveal" />
        </div>
        <ul className="mt-12 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {SHARED.map((item) => (
            <li key={item.title} className="reveal">
              <item.icon className="size-6 text-accent" />
              <h3 className="mt-3 font-semibold">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Members */}
      <section id="members" className="mx-auto max-w-6xl px-5 pb-20 sm:px-8 lg:pb-24">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className={HEADLINE}>The GetPhysical app is how you walk in</h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
            The GetPhysical app is being tested with its first venues. Leave your email and we will tell you when it
            opens.
          </p>
          <ButtonLink href="/contact?role=member" className="mt-8">
            Join the waitlist
          </ButtonLink>
        </div>
        <div className="reveal relative mt-14 overflow-hidden rounded-[2rem] bg-card px-6 pt-12 sm:px-12 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12 lg:pt-0">
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-2.5 bg-linear-to-b from-brand-coral via-brand-pink to-brand-magenta"
          />
          <div className="relative grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:py-14">
            {MEMBER_FEATURES.map((feature) => (
              <div key={feature.title}>
                <feature.icon className="size-7 text-accent" />
                <h3 className="font-display mt-4 text-xl">{feature.title}</h3>
                <p className="mt-2 leading-7 text-muted-foreground">{feature.body}</p>
              </div>
            ))}
          </div>
          <Tilt className="relative mx-auto my-12 w-fit lg:mr-6">
            <WalletPhone />
          </Tilt>
        </div>
      </section>

      {/* Inside the app: real screens */}
      <section className="pb-24 lg:pb-32">
        <h2 className={cn(HEADLINE, "mx-auto max-w-3xl px-5 text-center text-3xl sm:text-4xl")}>Inside the app</h2>
        <p className="mx-auto mt-4 max-w-xl px-5 text-center leading-7 text-muted-foreground">
          Screens from the version being tested now. Venue names and prices shown are samples.
        </p>
        <ul
          tabIndex={0}
          aria-label="App screens. Scroll sideways for more."
          className="mt-12 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-10 sm:px-8 xl:justify-center"
        >
          {APP_TOUR.map((item) => (
            <li key={item.screen} className="reveal w-[15.625rem] shrink-0 snap-center">
              <AppScreen screen={item.screen} />
              <h3 className="mt-6 font-semibold">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-5 pb-24 sm:px-8 lg:pb-32">
        <h2 className={cn(HEADLINE, "mx-auto max-w-3xl text-center")}>Two sides of the same front desk</h2>
        <ol className="mt-14 grid gap-8 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="reveal">
              <div className="flex h-44 items-end rounded-3xl bg-card p-6">
                <span className="font-display text-brand text-7xl leading-none">{index + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 leading-7 text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Closing */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-24 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:pb-32">
        <div>
          <h2 className={cn(HEADLINE, "text-3xl sm:text-4xl")}>Bring your venue on, or be first through the door</h2>
          <p className="mt-5 text-lg leading-8 text-muted-foreground">
            Tell us who you are and we will get back to you by email.
          </p>
          <ButtonLink href="/contact" className="mt-8">
            Get in touch <ArrowRight className="size-4" />
          </ButtonLink>
        </div>
        <div className="reveal relative flex h-80 items-center justify-center overflow-hidden rounded-[2rem] bg-card lg:h-96">
          <Emblem className="relative w-1/2" />
        </div>
      </section>
    </>
  );
}
