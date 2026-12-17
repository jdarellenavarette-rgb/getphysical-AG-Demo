# Web and Mobile Coordination

Read this before starting work in either app. Update it when a shared change lands.

**Last updated:** 2026-11-18 · Both apps are on `main`. Demo walkthrough: `docs/DEMO.md`.

## Lanes

| Lane                               | Owner                                                                                                                                                               | Rule                                                                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/mobile`                      | Mobile session                                                                                                                                                      | Not edited from the web session                                                                                                               |
| `apps/web`                         | Web session                                                                                                                                                         | Not edited from the mobile session                                                                                                            |
| `apps/site`                        | Website session                                                                                                                                                     | Public website. Does not import from `apps/web` or `apps/mobile`; shares only the logo files                                                  |
| `supabase/`, `packages/sodia-core` | One session at a time (currently: web session; migrations `20261118000001` member relationships, `20261118000002` product catalogue, `20261118000003` payout setup) | Additive only. New migration files; never edit an applied one. Lands as its own small pull request with database tests and regenerated types. |

Reviewers for each lane are listed in `.github/CODEOWNERS`. Update that file when a lane changes hands.

## Contracts both apps rely on today

Do not rename or change the shape of these without updating both apps in the same change.

| Contract                                                                                         | Mobile uses it for                                                   | Web uses it for                                           |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- | --------------------------------------------------------- |
| Pass QR payload `GP2:<pass_id>:<6 digits>` (`buildPassQrPayload`, `parseQrScan` in `sodia-core`) | Showing the membership card; staff scanner                           | Front-desk check-in                                       |
| `verify_pass_code(p_pass_id, p_code)` and `passVerifyResultSchema`, `describeDeniedScan`         | Staff scanner                                                        | Front-desk check-in, recent scans list                    |
| `access_scans` (insert only, via `verify_pass_code`)                                             | —                                                                    | Overview and check-in counts, last visit per member       |
| `conversations`, `messages`, `mark_conversation_read`                                            | Inbox and chat                                                       | Member inbox                                              |
| `send_crm_broadcast`                                                                             | Receives the resulting messages                                      | Broadcast composer                                        |
| `facility_memberships` (`status`, `source`)                                                      | —                                                                    | Members list, add, cancel, reactivate; broadcast audience |
| `facilities.day_pass_price_php`, `monthly_sub_price_php`                                         | Checkout price, through `payments-checkout` → `create_payment_order` | Editable in Settings                                      |
| `facilities` name, address, hours, amenities, capacity                                           | Not read yet (Venues tab is sample data)                             | Editable in Settings                                      |
| `profiles.username`                                                                              | Chosen at sign-up                                                    | Staff add a member by username                            |
| `profiles.roles`, `facility_staff.role`                                                          | Which workspaces appear                                              | Which facility and role the operator has                  |

## Member ↔ venue relationship (added 2026-11-18)

One rule, decided in the database and labelled by `sodia-core`, so a member and a venue always see the same thing.

**Standing** is derived from the membership and the member's passes; it is never stored:

| Standing    | Meaning                                                               |
| ----------- | --------------------------------------------------------------------- |
| `ACTIVE`    | Holds a valid pass, or belongs to a community club (no pass needed)   |
| `LAPSED`    | Gym member whose last pass has ended                                  |
| `NO_PASS`   | Gym member who has never held a pass (for example, added at the desk) |
| `PENDING`   | Awaiting approval                                                     |
| `CANCELLED` | Ended by the member or the venue                                      |

| Function                                                     | Who calls it        | What it does                                                                                        |
| ------------------------------------------------------------ | ------------------- | --------------------------------------------------------------------------------------------------- |
| `facility_member_directory(p_facility_id)`                   | Web (staff)         | Members with standing, pass end date, last visit, mute flag                                         |
| `my_memberships()`                                           | **Mobile (member)** | The member's venues with standing, pass end date, mute flag                                         |
| `leave_facility(p_facility_id)`                              | **Mobile (member)** | Leaves the venue. A paid pass stays valid until it ends.                                            |
| `set_venue_broadcasts_muted(p_facility_id, p_muted)`         | **Mobile (member)** | Stops or resumes the venue's broadcasts. Direct replies still arrive.                               |
| `grant_complimentary_pass(p_facility_id, p_user_id, p_days)` | Web (owner, admin)  | Door access without an app purchase. Creates a pass with `sku_id = 'COMP_PASS'`.                    |
| `end_membership(p_facility_id, p_user_id)`                   | Web (owner, admin)  | Cancels the membership and revokes valid passes                                                     |
| `send_crm_broadcast(…)`                                      | Web (staff)         | New audiences `ACTIVE` and `LAPSED`; every audience except a direct message skips members who muted |

Added 2026-12-17 (migration `20261118000023`), all called by **Mobile (member)**:

| Function                                     | What it does                                                                                 |
| -------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `upcoming_events(p_facility_id)`             | Published events that have not ended, with places left and the caller's own sign-up          |
| `register_for_event(p_event_id, p_category)` | Signs up or changes category. Refuses with `EVENT_FULL`, `EVENT_CLOSED`, `CATEGORY_REQUIRED` |
| `cancel_event_registration(p_event_id)`      | Gives the place back, until the person is marked as arrived                                  |
| `my_coaches()`                               | The member's coaches and invitations waiting; answered with `respond_coach_invite`           |
| `facility_takes_app_payments(p_facility_id)` | Whether checkout would be accepted, so the app can say "pay at the front desk" instead       |

Row schemas: `upcomingEventRowSchema`, `myCoachRowSchema`.

Added 2026-12-17 (migrations `20261118000024` to `20261118000026`):

| Function                                                                 | Who calls it        | What it does                                                            |
| ------------------------------------------------------------------------ | ------------------- | ----------------------------------------------------------------------- |
| `submit_problem_report(...)`                                             | Both apps           | Sends a report to the GetPhysical team; 10 an hour per account          |
| `problem_report_inbox(...)`, `set_problem_report_status(...)`            | Web (platform team) | The team's inbox; only accounts in `private.platform_admins`            |
| `accept_legal_documents(p_version, p_source)`, `my_legal_acceptances()`  | **Mobile (member)** | Records and reads acceptance of `LEGAL_VERSION` (`sodia-core/legal.ts`) |
| `my_contact_suggestions()`, `answer_contact_suggestion(p_contact_id, …)` | **Mobile (member)** | "Is this you?" for a business's record; email matches link at once      |
| `facility_contact_claims(p_facility_id)`, `decide_contact_claim(...)`    | Web (staff)         | Name-only claims the business confirms or turns down                    |

The app's business screens read `facility_staff` (with the business), `coach_roster()`, `facility_events()` and
today's `space_bookings`; see `WorkspaceModal` in the app.

Booking from the app (no new database functions): the venue sheet calls `facility_classes`, `book_class`,
`cancel_class_booking`, `court_availability`, `book_court` and `cancel_court_booking`, and reads the member's own
rows of `class_bookings` and `space_bookings`. Shared in `sodia-core` (`bookings.ts`): `facilityClassRowSchema`,
`courtAvailabilitySchema`, `freeCourtStarts()` and `courtPrice()`, which mirrors `price_space_booking`.

Shared helpers in `sodia-core` (`memberships.ts`): `memberStandingSchema`, `myMembershipRowSchema`, `memberDirectoryRowSchema`, `describeStanding()` (the same badge text and one-line explanation for both apps), `standingAllowsEntry()`.

## Venue catalogue and selling settings (added 2026-11-18)

Venues define what they sell. Nothing is hard-coded to "day pass" and "monthly" any more.

| Piece                                          | What it is                                                                                                                                                                                                                                                                              |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `facility_products`                            | One row per plan: `name`, `description`, `kind` (`PASS` one-off, ₱15 fee; `MEMBERSHIP`, 5% fee), `price_php`, `duration_days` (1–366), `is_active`. Readable by anyone when active; owners and admins write. Never deleted, only switched off.                                          |
| `facilities.sells_passes`, `sells_memberships` | Venue-wide switches. A venue that doesn't offer memberships turns the second one off and no membership can be bought, whatever the catalogue holds.                                                                                                                                     |
| `facilities.membership_grace_days`             | 0–30. How long a member still counts as `ACTIVE` after a pass ends. Door access is unaffected.                                                                                                                                                                                          |
| Checkout                                       | `payments-checkout` and `create_payment_order` accept **a product id** as `sku`, as well as the original `DAY_PASS` / `MONTHLY`. The order stores the product's name, price and length at the time of sale. The pass lasts `duration_days` and carries the product name in `pass_type`. |
| Errors                                         | `PRODUCT_NOT_AVAILABLE` (switched off, wrong venue, or the venue doesn't sell that kind); `SKU_NOT_FOR_SALE` unchanged.                                                                                                                                                                 |

**Backwards compatible.** The current mobile build sends `DAY_PASS` / `MONTHLY` and keeps working: each venue's standard day pass and standard monthly membership are catalogue rows (`legacy_sku`), and their price is mirrored into the original price columns. Switching one off stops it being sold through the original SKU too.

Shared helpers in `sodia-core` (`payments.ts`): `facilityProductSchema`, `productInputSchema`, `describeProductLength()`, and `checkoutRequestSchema` now accepting a product id.

## Payout setup (added 2026-11-18)

- `payments_mode()` returns `sandbox` or `live` for the whole platform (operator-set; `live` by default).
- In `sandbox`, a venue owner connects Maya test payments from the Business Suite. Checkout is unchanged for
  mobile: the same `payments-checkout` call returns a Maya sandbox checkout link.
- A venue that has not connected payouts still answers `FACILITY_PAYOUTS_NOT_CONFIGURED` at checkout. Mobile
  should show that as "This venue isn't taking payments yet", not as a generic error.

## Coach, events, team and bookings (added 2026-11-18)

Migration `20261118000006`. Web uses all of these; mobile uses none yet.

| Contract                                     | What it does                                                                                                                                                                                                     | What mobile needs to do                                                                                                                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Coach link consent                           | **Behaviour change.** `coach_clients` rows can no longer be inserted as `ACTIVE`. A link starts `PENDING` and only the invited side can accept. Scanning a coach code is unchanged (client asks, coach accepts). | Nothing if the app only scans coach codes.                                                                                                                                                     |
| `respond_coach_invite(p_coach_id, p_accept)` | The client accepts or declines an invitation a coach sent by username.                                                                                                                                           | Show pending invitations (`coach_clients` where `client_id = me`, `status = PENDING`, `invited_by = coach_id`) and call this. Until then, username invitations stay pending; coach codes work. |
| `invite_coach_client`, `coach_roster`        | Coach side, used by the web Clients page.                                                                                                                                                                        | Optional: reuse for a mobile coach view.                                                                                                                                                       |
| `event_registrations.checked_in_at`          | Set by staff with `set_event_attendance`.                                                                                                                                                                        | Optional: show "You're checked in". Sign-up is unchanged.                                                                                                                                      |
| `facility_spaces`, `space_bookings`          | Courts and desk bookings. Staff only.                                                                                                                                                                            | None. Booking from the app needs a new contract (availability read, payment).                                                                                                                  |
| `add_facility_staff`                         | Owners add staff; grants the `staff` or `coach` account role.                                                                                                                                                    | None: the app already reads the account role.                                                                                                                                                  |
| Business kinds                               | `facilities.category` may now be `Coaching` or `Event organizer` (both `COMMUNITY`).                                                                                                                             | Discover may want to hide or label these; they are not venues to visit.                                                                                                                        |

## Business kinds and workspaces (added 2026-11-18)

Migration `20261118000008`. `packages/sodia-core/src/workspaces.ts` is the single description of the four products
(GymDash, Clubdash, CoachDash, Organizer Pro): sections, wording, registry and whether the business is a venue.

| Contract                   | What it does                                                                                                                                                                          | Mobile                                                                                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `facilities.business_kind` | `GYM`, `STUDIO`, `CLUB`, `COACH`, `ORGANIZER`. Required; filled from registry and category when a client does not send it. Must match the registry (`GYM`/`STUDIO` are `COMMERCIAL`). | Role portals (staff scanner, CoachDash, Organizer Pro) should follow `WORKSPACES`.                                                                                           |
| Discover                   | `facilities_nearby` returns venues only.                                                                                                                                              | **Changed in the mobile lane:** `venueService.loadVenues` selects `business_kind` and lists `GYM`, `STUDIO`, `CLUB` only. Sample rows and one test fixture gained the field. |

## Contacts (added 2026-11-20)

Migration `20261118000009`. Web only; nothing changes for the app.

| Contract                                          | What it does                                                                                                                                                                                      | Mobile                                                                   |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `facility_imported_members` is the contacts table | A person a business knows who may have no account: imported, or added at the desk (`source`). `user_id` is set once matched.                                                                      | None.                                                                    |
| Automatic matching                                | When someone joins a business or signs up to its event, a contact there with the same **confirmed** email is linked to their account. Nothing is matched for a business the person has no tie to. | None. A future "is this you?" claim screen could replace email matching. |
| `space_bookings.contact_id`                       | A desk booking can point at an account, a contact, or just a name.                                                                                                                                | None.                                                                    |
| `facility_people(p_facility_id)`                  | One row per person for staff: members, contacts, event sign-ups, people with bookings.                                                                                                            | None.                                                                    |
| `business_coach_roster(p_facility_id)`            | A coaching business's clients across its coaches. Training figures are returned only to the coach the client accepted.                                                                            | None.                                                                    |

## Business profiles, follows and posts (added 2026-11-20)

Migration `20261118000010`. The suite writes posts today; **the app needs to read them** for the loop to close.

| Contract                           | What it does                                                                                                                            | What mobile needs to build                                                          |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `business_profile(p_facility_id)`  | Public profile: name, kind, about, hours, amenities, follower count, `is_following`, `is_member`, live post count. Callable signed out. | A business profile screen, reached from Discover, a scanned code, or a post.        |
| `business_follows`                 | Insert `{ facility_id }` to follow, delete own row to unfollow.                                                                         | Follow / Following button on the profile.                                           |
| `business_feed(p_limit, p_before)` | Live posts from businesses the person follows or is an active member of, newest first, with the linked event or plan.                   | Show these in the GetPhysical feed, with a button to sign up (event) or buy (plan). |
| `business_posts`                   | Readable by anyone when live (`PUBLISHED`, or `SCHEDULED` with `publish_at` in the past).                                               | Profile's post list: select by `facility_id`.                                       |
| `facilities.about`                 | Short description, edited in the suite. `venueService` now selects it.                                                                  | Show on the profile.                                                                |
| `transfer_facility_ownership`      | Owner hands a business to a teammate.                                                                                                   | None.                                                                               |

Until the app reads the feed, a post can also be sent as an inbox broadcast from the composer, which the app already shows.

## Legal documents (added 2026-11-23)

The drafts live in the web app at `/legal` (`/legal/terms`, `/legal/privacy`, `/legal/refunds`, `/legal/community`,
`/legal/business-terms`) and are readable signed out. The app should link to these same pages from sign-up and
Settings so there is one copy. The text is in `apps/web/src/lib/legal/documents.ts`. Two statements in the drafts
depend on the app and need confirming: that an account can be deleted in Settings, and that a post, message or
account can be reported from its menu.

## Classes, court prices, event fees, session packs, desk payments (added 2026-11-24)

Migrations `20261118000012` and `…13`. Built in the suite; these are what the app can use.

| Contract                                                                                                                 | What it does                                                                                                  | What mobile can build                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `facility_classes(p_facility_id, p_from, p_to)`                                                                          | A venue's timetable with places taken. Callable signed out.                                                   | A timetable on the venue's page.                                                                           |
| `book_class(p_session_id)` → `BOOKED` or `WAITLIST`; `cancel_class_booking(p_booking_id)`                                | A member books or gives up a place. The first person waiting is promoted automatically.                       | Book and cancel buttons; "You're on the waitlist". `class_bookings` is readable for the member's own rows. |
| `events.entry_fee_php`, `events.categories`; `event_registrations.category`                                              | An event's fee and categories; the entrant picks one category when signing up (must be one the event offers). | Show the fee and a category picker at sign-up. The fee is collected by the organizer for now.              |
| `coach_packs`, `coach_sessions`                                                                                          | Sessions a client bought and sessions held. Readable by the client.                                           | "4 of 10 sessions left" on the client's coach screen.                                                      |
| `facility_spaces.rate_php` / `peak_rate_php`, `facilities.peak_start_hour` / `peak_end_hour`, `space_bookings.price_php` | Court prices; a booking's price is set by the database.                                                       | Needed when booking from the app is built.                                                                 |
| `desk_payments`                                                                                                          | Staff-only, append-only record of money a business took itself.                                               | None.                                                                                                      |

A route-level `loading.tsx` must not be added to the web suite: it made in-place updates hang (see
`apps/web/src/lib/use-server-form.ts`).

## Brackets, plans, booked sessions, messages (added 2026-11-24)

| Contract                               | What it is                                                                                                                                                                                             | What mobile can do with it                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| `events.bracket` (jsonb)               | The event's draw. Shape is `bracketSchema` in `sodia-core` (`bracket.ts`); validate with it on read. Public wherever the event is.                                                                     | Show the bracket and live results on the event screen. Read only.              |
| `coach_plans`                          | A client's training week from a coach: `title`, `days` (`coachPlanDaysSchema`: `[{ weekday 0-6, focus }]`). One current plan per coach and client (`ended_at is null`). The client can read their own. | Show "this week from your coach" to the client.                                |
| `coach_sessions.held_at` in the future | A session booked ahead. It already takes a place in the pack.                                                                                                                                          | Show upcoming sessions to the client (needs a client read policy; none today). |
| `message_people`, automations          | Staff messages and automated messages arrive as ordinary `FACILITY` conversation messages.                                                                                                             | Nothing new: they appear in the existing business thread.                      |
| `desk_shifts`                          | Staff only.                                                                                                                                                                                            | None.                                                                          |

## Booking from the app (added 2026-11-25)

Everything a member can book is now bookable from the app. The screens are mobile work; the contracts are ready.

| What    | Contract                                                                                                                                                                                                                                                                                                                                                             | Notes                                                                                                           |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Classes | Read `class_sessions` (public timetable). `book_class(session_id)` returns `BOOKED` or `WAITLIST`; `cancel_class_booking(booking_id)`. Own rows in `class_bookings`.                                                                                                                                                                                                 | Since 2026-11-24.                                                                                               |
| Events  | Insert into `event_registrations`; the event code deep link already opens the event.                                                                                                                                                                                                                                                                                 | Unchanged.                                                                                                      |
| Courts  | `court_availability(facility_id, day)` returns `{ open, courts: [{ id, name, sport, parent_id, rate_php, peak_rate_php, taken: [{ starts_at, ends_at }] }], limits, peak_start_hour, peak_end_hour }`. `book_court(space_id, starts_at, minutes)` returns `{ id, starts_at, ends_at, price_php }`. `cancel_court_booking(booking_id)`. Own rows in `space_bookings`. | `open` is false until the club switches on "Take bookings from the GetPhysical app" (`facilities.app_booking`). |

Court booking rules, enforced in the database: starts on the hour or half hour; 30 to 180 minutes in half-hour steps; up to 30 days ahead; three upcoming bookings per person per club. Errors to handle: `APP_BOOKING_CLOSED`, `INVALID_BOOKING_TIME`, `INVALID_BOOKING_LENGTH`, `BOOKING_LIMIT_REACHED`, `SPACE_ALREADY_BOOKED`, `SPACE_LAYOUT_CONFLICT`, `BOOKING_NOT_CANCELLABLE`. `taken` already includes the 15-minute changeover around a booking of the same floor in another layout, and never says who booked. No payment is taken: the booking is unpaid until the desk records it.

## Closed businesses (added 2026-12-02)

`facilities.closed_at` is set when an owner closes a business. `facilities_nearby` leaves closed venues out. A venue
someone already belongs to can still be read directly, so the app should check `closed_at` and show it as closed
rather than offer passes or bookings; its plans are switched off and `app_booking` is false while it is closed.

## Mobile status against these contracts (2026-11-18)

Built and covered by automated tests with a stand-in backend; not yet run on a phone against staging.

| Item                                                                       | State | Where                                                                        |
| -------------------------------------------------------------------------- | ----- | ---------------------------------------------------------------------------- |
| Wallet reads `passes`, including desk-granted `COMP_PASS`                  | Done  | `apps/mobile/src/services/memberService.ts`, `components/cards/`             |
| Venue sheet lists `facility_products` and sends the product id to checkout | Done  | `services/venueService.ts`, `hooks/useVenuePlans.ts`, `hooks/useCheckout.ts` |
| "My venues" with standing, Leave and Mute                                  | Done  | `components/profile/MyVenuesModal.tsx`                                       |
| Discover reads `facilities`                                                | Done  | `hooks/useDiscoverVenues.ts`                                                 |
| Username shown with copy or share                                          | Done  | `components/common/SettingsMemberCard.tsx`                                   |
| Friendly checkout errors                                                   | Done  | `services/paymentService.ts`                                                 |

Still open on mobile:

- No signal for "payment confirmed": the wallet polls for about three minutes after checkout opens. A realtime subscription on `passes` would be more direct.
- One-tap copy of the username needs `expo-clipboard`, which is not on the approved list.
- The sample venues, coaches, clubs and court grid were removed from the app on 2026-12-07. Discover lists only venues read from the database.
- After joining by venue code, "View passes" opens the web link instead of the in-app venue sheet.

## Demo venue

`create_demo_venue()` (test mode only) gives the signed-in person a sample gym they own. The Business Suite no longer offers it (buttons removed 2026-12-07); the browser tests call it directly, and Settings still lets someone remove demo workspaces they already have. Sample members use `@demo.getphysical.test` addresses and cannot sign in.

## What web will not do without agreement

- Change anything further in `supabase/` or `sodia-core` beyond the member-relationship migration above.

## Checks that prove neither side broke the other

Run on any branch before merging:

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm --filter @getphysical/web exec tsc --noEmit
pnpm --filter @getphysical/mobile exec tsc --noEmit
pnpm --filter @getphysical/mobile test
pnpm --filter sodia-core test
pnpm typecheck:functions
pnpm db:types:check
pnpm db:test
```

## Changes made in the other lane

- 2026-11-18, web session → `apps/mobile/src/data/discoverData.ts`: added `membership_grace_days`, `sells_memberships`, `sells_passes` to the eight sample venues. The venue row type gained these three required columns, and the mobile app would not compile without them. No behaviour change.
