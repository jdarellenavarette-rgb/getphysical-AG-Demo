# Official GetPhysical website

The official GetPhysical website. It is a separate app from the Business Suite (`apps/web`): its own
Next.js project and its own deployment, sharing only the logo.

| Page       | What it is                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| `/`        | Home: for businesses (GymDash, Clubdash, CoachDash, Organizer Pro), for members (the GetPhysical app), how it works |
| `/contact` | Contact and waitlist form. `/contact?role=member` opens with "I train" chosen                                       |

Next.js (App Router), Tailwind CSS, Lucide icons, Zod. No database.

## Run it

From the repository root:

```bash
pnpm install
```

```bash
cp apps/site/.env.example apps/site/.env.local
```

```bash
pnpm --filter @getphysical/site dev
```

Then open http://localhost:3100.

## Settings

Set these in `.env.local` locally and in the host's environment settings when deployed.

| Name                   | What it does                                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | This site's public address. Used for link previews and the sitemap.                                        |
| `NEXT_PUBLIC_APP_URL`  | The Business Suite's address. "Sign in", "Open your business" and the legal links point there.             |
| `RESEND_API_KEY`       | Resend key used to email contact-form submissions. Sending access is enough.                               |
| `CONTACT_TO_EMAIL`     | Where submissions are delivered.                                                                           |
| `CONTACT_FROM_EMAIL`   | Sender, on a domain verified in Resend (for example `GetPhysical <no-reply@contact.getphysical.fitness>`). |

Until the three contact settings are present, the form shows "not switched on yet" and its button is disabled.
Submissions are emailed and not stored anywhere else. The sender also gets a short "we received your
message" email; it never repeats what they typed, and replies to it go to `CONTACT_TO_EMAIL`. Each
submission therefore uses two emails from the Resend allowance.

## Deploy

Create a second Vercel project from this repository with **Root Directory** set to `apps/site`
(framework: Next.js; `vercel.json` sets the rest), add the settings above, and attach the domain.
The Business Suite's own Vercel project (`apps/web`) is unaffected.

## Look

The site is dark throughout, like the app, with the gradient from the GetPhysical business card running coral
(`#fc8364`) to pink (`#fb437f`) to magenta (`#fc01cd`). Colours live in `src/app/globals.css`. Body text is
Montserrat and headlines are Archivo; both are bundled in `public/fonts`. The Business Suite still uses its
own rose palette, so the two do not match yet.

## 3D and motion

- `src/webgl/emblem-particles.ts`: the hero. The emblem as a cloud of points (Three.js) that assembles on load,
  moves away from the pointer and scatters on scroll.
- `src/webgl/gradient-flow.ts`: the flowing gradient behind the members panel (a fragment shader).
- `src/components/WebGLLayer.tsx` loads a scene only when its section is near the screen and the browser is
  idle. Nothing 3D loads for visitors who ask for reduced motion or have no WebGL, and a scene switches
  itself off if its first frames are too slow. In each case the static version underneath stays.
- Scroll reveals, parallax and the progress line are CSS scroll-driven animations (`globals.css`); browsers
  without them show the content with no animation. Smooth wheel scrolling is Lenis (`SmoothScroll.tsx`).

## Checks

Formatting, lint, typecheck and a production build run in the repository's CI (`.github/workflows/ci.yml`).

The product pictures are illustrations drawn in code (`src/components/scenes.tsx`), not screenshots.
