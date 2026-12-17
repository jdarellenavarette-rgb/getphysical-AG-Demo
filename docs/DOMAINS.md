# Domains

The single reference for which address serves what. Decided 2026-12-08. Update this file first when an
address changes, then the settings it lists.

## The map

| Address                        | Serves                                                           | Code                      | Hosted on                       |
| ------------------------------ | ---------------------------------------------------------------- | ------------------------- | ------------------------------- |
| `getphysical.fitness`          | Official GetPhysical website                                     | `apps/site`               | Vercel (website project)        |
| `www.getphysical.fitness`      | Redirects to `getphysical.fitness`                               | —                         | Vercel (website project)        |
| `business.getphysical.fitness` | Business Suite                                                   | `apps/web`                | Vercel (suite project)          |
| `app.getphysical.fitness`      | GetPhysical app on the web, and the links that QR codes open     | `apps/mobile` (web build) | Vercel (app project, to create) |
| `contact.getphysical.fitness`  | Email sent by the product (sign-in codes, contact form, notices) | —                         | Resend                          |

Testing copies use the same names with `staging-` in front of the first label, for example
`staging-business.getphysical.fitness`. Vercel's automatic preview addresses cover day-to-day review.

Mail for people (`info@getphysical.fitness` and similar) stays on the main domain with Google Workspace.
Resend never sends from the main domain, so the two cannot interfere.

## State on 2026-12-08 (from public DNS)

| Name                      | Today                                                       | Needed                         |
| ------------------------- | ----------------------------------------------------------- | ------------------------------ |
| `getphysical.fitness`     | Squarespace "Coming Soon" page (four Squarespace A records) | Point at the website on Vercel |
| `www`                     | CNAME to `ext-sq.squarespace.com`                           | Point at the website on Vercel |
| `business`                | Does not exist                                              | Point at the Business Suite    |
| `app`                     | Does not exist                                              | Add when the web app exists    |
| Mail (`MX`, SPF)          | Google (`smtp.google.com`, `include:_spf.google.com`)       | Leave as it is                 |
| `_dmarc`                  | Missing                                                     | Add (below)                    |
| `contact`, `send.contact` | Resend sending and receiving records present                | Leave as they are              |

DNS is hosted by Squarespace (`nsd1`–`nsd4.squarespacedns.com`).

`getphysical.app` is **not** part of this map. It is registered through a different provider and points at a
server that is not ours. The app's QR links used to default to it; they now default to
`app.getphysical.fitness` (see "In the code").

## DNS records to create

In Squarespace: **Domains → getphysical.fitness → DNS → DNS Settings → Custom records**.

Add each domain to its Vercel project first (**Project → Settings → Domains**). Vercel then shows the exact
value for each record. Use the value Vercel shows if it differs from the usual one listed here.

| Step | Host       | Type  | Value (usual)                                 | Notes                                                                      |
| ---- | ---------- | ----- | --------------------------------------------- | -------------------------------------------------------------------------- |
| 1    | `business` | CNAME | `cname.vercel-dns.com`                        | Safe to add at any time: nothing uses this name today                      |
| 2    | `_dmarc`   | TXT   | `v=DMARC1; p=none; rua=mailto:<your mailbox>` | Safe to add at any time. Tighten to `p=quarantine` after a clean month     |
| 3    | `@`        | A     | `76.76.21.21`                                 | Replaces the four Squarespace A records. Do this when the website is ready |
| 4    | `www`      | CNAME | `cname.vercel-dns.com`                        | Replaces the Squarespace CNAME. Same moment as step 3                      |
| 5    | `app`      | CNAME | to be decided                                 | When the web app is deployed                                               |

Steps 3 and 4 take the "Coming Soon" page offline. In the same DNS screen, remove the **Squarespace Defaults**
preset (the four A records and the `www` CNAME) so the old and new records do not compete.

Do not touch: the Google `MX` record, the SPF `TXT` record, or anything under `contact`.

## Settings that must follow the DNS

| Where                                         | Setting                                     | Value                                                                    |
| --------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------ |
| Vercel, website project                       | `NEXT_PUBLIC_SITE_URL`                      | `https://getphysical.fitness`                                            |
| Vercel, website project                       | `NEXT_PUBLIC_APP_URL`                       | `https://business.getphysical.fitness`                                   |
| Vercel, suite project                         | `NEXT_PUBLIC_SITE_URL`                      | `https://business.getphysical.fitness`                                   |
| Supabase → Authentication → URL Configuration | Site URL                                    | `https://business.getphysical.fitness`                                   |
| Supabase → Authentication → URL Configuration | Redirect URLs (add, keep the existing ones) | `https://business.getphysical.fitness/auth/callback` and `/auth/confirm` |
| Google Cloud → OAuth client                   | Authorised JavaScript origins (add)         | `https://business.getphysical.fitness`                                   |
| Mobile build (when `app` exists)              | `EXPO_PUBLIC_APP_URL`                       | `https://app.getphysical.fitness`                                        |

Sign-in on the new Business Suite address fails until the Supabase and Google entries are added. The current
`getphysical-ag-demo.vercel.app` address keeps working throughout.

## In the code

- `apps/site/src/lib/site.ts` reads `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_APP_URL`. Until the Business Suite
  is live on its new address, the website's sign-in links fall back to `getphysical-ag-demo.vercel.app`.
- `apps/web` takes its address from the request, so it needs no code change to answer on a new domain.
- `apps/mobile/src/lib/appLinks.ts` builds QR and venue links on `EXPO_PUBLIC_APP_URL`, defaulting to
  `https://app.getphysical.fitness`. Those links open nothing until that address is served, and universal
  links need the app registered for that domain.

## The app on the web (`app.getphysical.fitness`)

`apps/mobile` also builds as a website that people can add to their phone's home screen, so early testers
need no App Store or Play Store. `pnpm --filter @getphysical/mobile build:web` writes it to `apps/mobile/dist`;
`apps/mobile/vercel.json` tells Vercel how to build and serve it.

To put it live:

1. Vercel → **Add New → Project** → this repository → **Root Directory** `apps/mobile`. Leave the build
   settings alone; they come from `vercel.json`.
2. In that project's **Settings → Environment Variables**, add `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_ANON_KEY` (the same public values the phone build uses), and `EXPO_PUBLIC_MAPS_API_KEY`
   if the map key is in use. Never the `service_role` key.
3. **Settings → Domains** → add `app.getphysical.fitness`, then create the CNAME record Vercel shows, in
   Squarespace.
4. Supabase → **Authentication → URL Configuration → Redirect URLs** → add `https://app.getphysical.fitness`.
   Google Cloud → OAuth client → **Authorised JavaScript origins** → add the same address. Until then, email
   codes work on the web and "Continue with Google" does not.

To install it: on iPhone, open the address in Safari → **Share → Add to Home Screen**. On Android, open it in
Chrome → menu → **Add to Home screen** (or **Install app**).

What differs from the store app:

- The sign-in is kept in the browser's own storage for that address, not in the phone's keychain.
- No Apple sign-in sheet, no vibration feedback, no health data, no push notifications.
- It needs a connection to open; there is no offline copy of the app itself.
- A QR link opened in the browser lands on the app's home screen; the code is redeemed from the in-app scanner.
