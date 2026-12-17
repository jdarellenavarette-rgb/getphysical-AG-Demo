import type { WorkspaceSection } from "sodia-core";
import type { SuiteNavItem } from "./nav";

/** Remembers, in this browser, that the tour has been seen. Written by the tour itself. */
export const TOUR_SEEN_COOKIE = "gp_tour_seen";
/** Fired on `window` to start the tour again (Settings → Take the tour). */
export const TOUR_START_EVENT = "gp:start-tour";

export interface TourStep {
  /** The menu item to point at (`data-tour` on its link). Null for a step about the suite as a whole. */
  target: WorkspaceSection | null;
  title: string;
  body: string;
}

const SECTION_NOTES: Record<WorkspaceSection, string> = {
  home: "Your starting point each day: what needs attention now and what is coming up.",
  members: "Everyone who belongs to your business, and where each of them stands.",
  checkin: "Scan a membership card at the door to let someone in.",
  schedule: "Your courts and the bookings on them, day by day.",
  classes: "Your timetable, and who has a place in each class.",
  till: "Your shift at the desk: record what you take and count the drawer when you finish.",
  events: "Publish an event, share its sign-up code and check people in on the day.",
  clients: "The people you coach, and how recently each one trained.",
  inbox: "Conversations with your people, one to one or as a broadcast to a group.",
  posts: "News and offers for the people who follow your business.",
  plans: "What you sell and what it costs. You choose the names, prices and lengths.",
  payouts: "How you will be paid for what you sell in the app. Coming soon.",
  sales: "Every sale in one list, with an export for your books.",
  settings: "Your business details and team. You can replay this tour from here at any time.",
};

/** The tour for one workspace: a welcome, one stop per menu item this person has, and a send-off. */
export function tourStepsFor(items: readonly SuiteNavItem[], product: string): TourStep[] {
  return [
    {
      target: null,
      title: `Welcome to ${product}`,
      body: "Here is a quick look at where everything is. It takes about a minute, and you can skip it at any point.",
    },
    ...items.map((item) => ({ target: item.icon, title: item.label, body: SECTION_NOTES[item.icon] })),
    {
      target: null,
      title: "That's the tour",
      body: "Your home screen has a short getting-started list. Do the steps in any order, skip the ones that can wait, and change anything later.",
    },
  ];
}
